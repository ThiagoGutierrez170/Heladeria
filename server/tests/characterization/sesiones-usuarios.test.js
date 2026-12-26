import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { aislarPersistencia, firmaEfimera, solicitar } from '../support/router-aislado.js';
import { altaYEdicion } from '../support/maestro-en-memoria.js';

let Usuario, Sesion, sesiones, usuarios;

beforeEach(async t => {
    aislarPersistencia(t);
    ({ default: Sesion } = await import('../../src/modules/auth/sesion.models.js'));
    const registros = new Map();
    t.mock.method(Sesion.collection, 'insertOne', async doc => {
        registros.set(String(doc._id), { ...doc });
        return { acknowledged: true, insertedId: doc._id };
    });
    t.mock.method(Sesion.collection, 'findOne', async filtro => {
        const doc = registros.get(String(filtro._id));
        return doc && doc.usuario.equals(filtro.usuario) ? doc : null;
    });
    t.mock.method(Sesion.collection, 'deleteOne', async filtro => ({
        deletedCount: Number(registros.delete(String(filtro._id)))
    }));
    ({ default: Usuario } = await import('../../src/modules/usuarios/usuario.models.js'));
    ({ default: sesiones } = await import('../../src/modules/auth/sesiones.routes.js'));
    ({ default: usuarios } = await import('../../src/modules/usuarios/usuario.routes.js'));
});

function claveEfimera() {
    return randomBytes(24).toString('hex');
}

async function cuentaConocida(t, rol) {
    const clave = claveEfimera();
    const cuenta = new Usuario({
        _id: '000000000000000000000031', nombreUsuario: 'Cuenta de prueba',
        correo: 'cuenta@example.invalid', rol, contraseña: await bcrypt.hash(clave, 4),
    });
    t.mock.method(Usuario.collection, 'findOne', async filtro =>
        (filtro.correo === cuenta.correo || cuenta._id.equals(filtro._id)) ? cuenta.toObject() : null);
    return { cuenta, clave };
}

for (const rol of ['administrador', 'usuario', 'supervisor']) {
    test('T03 · login, verificación y logout de ' + rol, async t => {
        const firma = firmaEfimera(t);
        const { cuenta, clave } = await cuentaConocida(t, rol);
        const login = await solicitar(sesiones, 'POST', '/login', {
            body: { correo: cuenta.correo, contraseña: clave },
        });
        assert.equal(login.codigo, 200);
        assert.equal(typeof login.datos.message, 'string');
        const identidad = { id: String(cuenta._id), rol };
        assert.deepEqual(Object.keys(login.datos.usuario).sort(), ['id', 'nombreUsuario', 'rol']);
        assert.equal(login.datos.usuario.id, identidad.id);
        assert.equal(login.datos.usuario.rol, rol);
        assert.equal(login.datos.usuario.nombreUsuario, cuenta.nombreUsuario);
        const claims = jwt.verify(login.datos.token, firma);
        assert.equal(claims.id, identidad.id);
        assert.match(claims.jti, /^[a-f0-9]{24}$/);
        assert.equal(claims.exp - claims.iat, 604800);

        const headers = { authorization: 'Bearer ' + login.datos.token };
        const verificacion = await solicitar(sesiones, 'GET', '/verificar-sesion', { headers });
        assert.equal(verificacion.codigo, 200);
        assert.deepEqual(verificacion.datos.usuario, identidad);
        const cierre = await solicitar(sesiones, 'POST', '/logout', { headers });
        assert.equal(cierre.codigo, 200);
        assert.equal(typeof cierre.datos.message, 'string');
        assert.equal((await solicitar(sesiones, 'GET', '/verificar-sesion', { headers })).codigo, 401);
    });
}

function verificarRechazo(respuesta, materialPrivado) {
    assert.equal(respuesta.codigo, 401);
    assert.deepEqual(Object.keys(respuesta.datos), ['error']);
    assert.equal(typeof respuesta.datos.error, 'string');
    assert.ok(materialPrivado.every(valor => !respuesta.datos.error.includes(valor)));
}

test('T04 · cuenta conocida con contraseña incorrecta', async t => {
    firmaEfimera(t);
    const { cuenta } = await cuentaConocida(t, 'usuario');
    const incorrecta = claveEfimera();
    verificarRechazo(await solicitar(sesiones, 'POST', '/login', {
        body: { correo: cuenta.correo, contraseña: incorrecta },
    }), [incorrecta, cuenta.contraseña]);
});

test('T04 · sesión con firma de prueba válida y expiración pasada', async t => {
    const token = jwt.sign({ id: '000000000000000000000031', rol: 'usuario', exp: 1 }, firmaEfimera(t));
    verificarRechazo(await solicitar(sesiones, 'GET', '/verificar-sesion', {
        headers: { authorization: 'Bearer ' + token },
    }), [token]);
});

test('T05 · alta, lista de campos públicos, detalle, dos ediciones y baja de una cuenta', async t => {
    firmaEfimera(t);
    const admin = await cuentaConocida(t, 'administrador');
    const login = await solicitar(sesiones, 'POST', '/login', {
        body: { correo: admin.cuenta.correo, contraseña: admin.clave },
    });
    assert.equal(login.codigo, 200);
    const headers = { authorization: 'Bearer ' + login.datos.token };
    const pedir = (router, method, url, body) => solicitar(router, method, url, { headers, body });
    const almacen = altaYEdicion(t, Usuario);
    const campos = { nombreUsuario: 'Usuario de prueba', correo: 'alta@example.invalid', rol: 'usuario' };
    const clave = claveEfimera();
    let consultasCorreo = 0;
    t.mock.method(Usuario.collection, 'findOne', async filtro => {
        if (admin.cuenta._id.equals(filtro._id)) return admin.cuenta.toObject();
        consultasCorreo++;
        assert.deepEqual(Object.keys(filtro), ['correo']);
        assert.equal(filtro.correo, campos.correo);
        return null;
    });
    const alta = await pedir(usuarios, 'POST', '/', { ...campos, contraseña: clave, versionSesiones: 'externa' });
    assert.equal(alta.codigo, 201);
    assert.equal(consultasCorreo, 1);
    const id = alta.datos.nuevoUsuario._id;
    assert.match(id, /^[0-9a-f]{24}$/);
    const original = almacen.porId(id);
    assert.equal(original.versionSesiones, null);
    assert.ok(await bcrypt.compare(clave, original.contraseña));

    t.mock.method(Usuario.collection, 'find', (filtro, opciones) => {
        assert.deepEqual(filtro, {});
        assert.deepEqual(opciones.projection, { nombreUsuario: 1, correo: 1, rol: 1 });
        return { toArray: async () => [{ _id: original._id, ...campos }] };
    });
    const lista = await pedir(usuarios, 'GET', '/lista');
    assert.equal(lista.codigo, 200);
    assert.equal(lista.datos.length, 1);
    assert.deepEqual(Object.keys(lista.datos[0]).sort(), ['_id', 'correo', 'nombreUsuario', 'rol']);
    assert.deepEqual(lista.datos[0], { _id: id, ...campos });
    t.mock.method(Usuario.collection, 'findOne', async filtro => {
        if (admin.cuenta._id.equals(filtro._id)) return admin.cuenta.toObject();
        return filtro.correo === campos.correo ? almacen.porId(id) : almacen.porId(filtro._id);
    });
    const detalle = await pedir(usuarios, 'GET', '/' + id);
    assert.equal(detalle.codigo, 200);
    assert.equal(detalle.datos._id, id);
    assert.equal(detalle.datos.nombreUsuario, campos.nombreUsuario);

    for (const datos of [alta.datos.nuevoUsuario, detalle.datos]) {
        assert.deepEqual(Object.keys(datos).sort(), ['_id', 'correo', 'nombreUsuario', 'rol']);
    }
    async function abrir(contraseña) {
        const respuesta = await solicitar(sesiones, 'POST', '/login', { body: { correo: campos.correo, contraseña } });
        assert.equal(respuesta.codigo, 200);
        return { authorization: 'Bearer ' + respuesta.datos.token };
    }
    const verificar = async headers => (await solicitar(sesiones, 'GET', '/verificar-sesion', { headers })).codigo;
    const primera = await abrir(clave);
    const segunda = await abrir(clave);
    assert.equal((await solicitar(sesiones, 'POST', '/logout', { headers: primera })).codigo, 200);
    assert.equal(await verificar(primera), 401);
    assert.equal(await verificar(segunda), 200);
    const tercera = await abrir(clave);
    const cambios = { ...campos, nombreUsuario: 'Nombre actualizado', rol: 'supervisor', versionSesiones: 'externa' };
    const edicion = await pedir(usuarios, 'PUT', '/' + id, cambios);
    assert.equal(edicion.codigo, 200);
    assert.equal(edicion.datos.usuario._id, id);
    assert.equal(edicion.datos.usuario.rol, cambios.rol);
    assert.equal(edicion.datos.usuario.nombreUsuario, cambios.nombreUsuario);
    assert.notEqual(almacen.porId(id).versionSesiones, cambios.versionSesiones);
    assert.ok(await bcrypt.compare(clave, almacen.porId(id).contraseña));
    assert.equal(await verificar(segunda), 401);
    assert.equal(await verificar(tercera), 401);
    const previaRotacion = await abrir(clave);
    const nuevaClave = claveEfimera();
    const rotacion = await pedir(usuarios, 'PUT', '/' + id, { ...cambios, contraseña: nuevaClave });
    assert.equal(rotacion.codigo, 200);
    assert.equal(rotacion.datos.usuario._id, id);
    assert.equal(await verificar(previaRotacion), 401);
    assert.deepEqual(Object.keys(rotacion.datos.usuario).sort(), ['_id', 'correo', 'nombreUsuario', 'rol']);
    const previaBaja = await abrir(nuevaClave);
    const hashActual = almacen.porId(id).contraseña;
    assert.ok(await bcrypt.compare(nuevaClave, hashActual));
    assert.equal(await bcrypt.compare(clave, hashActual), false);

    t.mock.method(Usuario.collection, 'findOneAndDelete', async filtro => almacen.eliminar(filtro._id));
    const baja = await pedir(usuarios, 'DELETE', '/' + id);
    assert.equal(baja.codigo, 200);
    assert.equal(await verificar(previaBaja), 401);
    assert.equal((await pedir(usuarios, 'GET', '/' + id)).codigo, 404);
});

test('Cabeceras inválidas y JWT antiguos, alterados o con algoritmo distinto', async t => {
    const firma = firmaEfimera(t);
    const payload = { id: '000000000000000000000031', jti: '000000000000000000000032' };
    for (const authorization of [undefined, 'Basic abc', 'Bearer', 'Bearer a b', 'Bearer inválido',
        'Bearer ' + jwt.sign(payload, firma, { algorithm: 'HS384', expiresIn: '7d' }),
        'Bearer ' + jwt.sign(payload, claveEfimera(), { expiresIn: '7d' }),
        'Bearer ' + jwt.sign({ id: payload.id, rol: 'usuario' }, firma, { expiresIn: '1m' }),
        'Bearer ' + jwt.sign(payload, firma)]) {
        assert.equal((await solicitar(sesiones, 'GET', '/verificar-sesion', { headers: { authorization } })).codigo, 401);
    }
});

test('Caducidad absoluta al segundo exacto, sin renovación por uso', async t => {
    firmaEfimera(t);
    const { cuenta, clave } = await cuentaConocida(t, 'usuario');
    const inicio = Date.now();
    const reloj = t.mock.method(Date, 'now', () => inicio);
    const respuesta = await solicitar(sesiones, 'POST', '/login', { body: { correo: cuenta.correo, contraseña: clave } });
    const headers = { authorization: 'Bearer ' + respuesta.datos.token };
    const fin = jwt.decode(respuesta.datos.token).exp * 1000;
    reloj.mock.mockImplementation(() => fin - 1);
    assert.equal((await solicitar(sesiones, 'GET', '/verificar-sesion', { headers })).codigo, 200);
    reloj.mock.mockImplementation(() => fin);
    assert.equal((await solicitar(sesiones, 'GET', '/verificar-sesion', { headers })).codigo, 401);
});

test('Persistencia indisponible en emisión, verificación y revocación', async t => {
    firmaEfimera(t);
    const { cuenta, clave } = await cuentaConocida(t, 'usuario');
    const body = { correo: cuenta.correo, contraseña: clave };
    const abrir = () => solicitar(sesiones, 'POST', '/login', { body });
    const headers = { authorization: 'Bearer ' + (await abrir()).datos.token };
    const fallo = () => { throw Error('detalle privado'); };
    for (const [coleccion, metodo, peticion] of [
        [Sesion.collection, 'insertOne', abrir],
        [Sesion.collection, 'findOne', () => solicitar(sesiones, 'GET', '/verificar-sesion', { headers })],
        [Usuario.collection, 'findOne', () => solicitar(sesiones, 'GET', '/verificar-sesion', { headers })],
        [Sesion.collection, 'deleteOne', () => solicitar(sesiones, 'POST', '/logout', { headers })]
    ]) {
        t.mock.method(coleccion, metodo, fallo, { times: 1 });
        const respuesta = await peticion();
        assert.deepEqual(respuesta, { codigo: 503, datos: { error: 'Servicio de sesión no disponible' } });
    }
});

test('Credenciales inválidas uniformes y límite local por IP y ventana', async t => {
    const { cuenta } = await cuentaConocida(t, 'usuario');
    const inicio = Date.now();
    const reloj = t.mock.method(Date, 'now', () => inicio);
    const intento = correo => solicitar(sesiones, 'POST', '/login', {
        ip: '192.0.2.1', headers: { 'x-forwarded-for': claveEfimera() }, body: { correo, contraseña: 'incorrecta' }
    });
    const rechazo = await intento(cuenta.correo);
    assert.equal(rechazo.codigo, 401);
    for (let i = 1; i < 30; i++) assert.deepEqual(await intento('ausente@example.invalid'), rechazo);
    assert.equal((await intento(cuenta.correo)).codigo, 429);
    reloj.mock.mockImplementation(() => inicio + 900000);
    assert.deepEqual(await intento(cuenta.correo), rechazo);
});

test('Cuenta heredada, rol vigente y vencimiento persistido antes de la limpieza TTL', async t => {
    const firma = firmaEfimera(t);
    const { cuenta, clave } = await cuentaConocida(t, 'usuario');
    const heredada = cuenta.toObject();
    delete heredada.versionSesiones;
    t.mock.method(Usuario.collection, 'findOne', async () => heredada);
    const inicio = await solicitar(sesiones, 'POST', '/login', { body: {
        correo: cuenta.correo, contraseña: clave, rol: 'administrador'
    } });
    assert.equal(inicio.codigo, 200);
    const claims = jwt.verify(inicio.datos.token, firma);
    const headers = { authorization: 'Bearer ' + jwt.sign({ ...claims, rol: 'administrador' }, firma) };
    const verificar = () => solicitar(sesiones, 'GET', '/verificar-sesion', { headers });
    assert.deepEqual((await verificar()).datos.usuario, { id: String(cuenta._id), rol: 'usuario' });
    t.mock.method(Sesion.collection, 'findOne', async filtro => ({
        _id: filtro._id, usuario: cuenta._id, vence: new Date(0)
    }));
    assert.equal((await verificar()).codigo, 401);
});
