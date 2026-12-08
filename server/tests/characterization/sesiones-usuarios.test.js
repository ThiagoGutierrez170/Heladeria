import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { aislarPersistencia, comoAdministrador, firmaEfimera, solicitar } from '../support/router-aislado.js';
import { altaYEdicion } from '../support/maestro-en-memoria.js';

let Usuario, sesiones, usuarios;

beforeEach(async t => {
    aislarPersistencia(t);
    ({ default: Usuario } = await import('../../src/models/usuario.models.js'));
    ({ default: sesiones } = await import('../../src/routes/sesiones.routes.js'));
    ({ default: usuarios } = await import('../../src/routes/usuario.routes.js'));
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
        filtro.correo === cuenta.correo ? cuenta.toObject() : null);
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
        assert.equal(claims.rol, rol);

        const headers = { authorization: 'Bearer ' + login.datos.token };
        const verificacion = await solicitar(sesiones, 'GET', '/verificar-sesion', { headers });
        assert.equal(verificacion.codigo, 200);
        assert.deepEqual(verificacion.datos.usuario, identidad);
        const cierre = await solicitar(sesiones, 'POST', '/logout', { headers });
        assert.equal(cierre.codigo, 200);
        assert.equal(typeof cierre.datos.message, 'string');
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

test('T05 · alta, lista pública, detalle, dos ediciones y baja de una cuenta', async t => {
    const pedir = comoAdministrador(t);
    const almacen = altaYEdicion(t, Usuario);
    const campos = { nombreUsuario: 'Usuario de prueba', correo: 'alta@example.invalid', rol: 'usuario' };
    const clave = claveEfimera();
    const consultaInicial = t.mock.method(Usuario.collection, 'findOne', async filtro => {
        assert.deepEqual(Object.keys(filtro), ['correo']);
        assert.equal(filtro.correo, campos.correo);
        return null;
    }, { times: 1 });
    const alta = await pedir(usuarios, 'POST', '/', { ...campos, contraseña: clave });
    assert.equal(alta.codigo, 201);
    assert.equal(consultaInicial.mock.callCount(), 1);
    const id = alta.datos.nuevoUsuario._id;
    assert.match(id, /^[0-9a-f]{24}$/);
    const original = almacen.porId(id);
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
    t.mock.method(Usuario.collection, 'findOne', async filtro => almacen.porId(filtro._id));
    const detalle = await pedir(usuarios, 'GET', '/' + id);
    assert.equal(detalle.codigo, 200);
    assert.equal(detalle.datos._id, id);
    assert.equal(detalle.datos.nombreUsuario, campos.nombreUsuario);

    const cambios = { ...campos, nombreUsuario: 'Nombre actualizado', rol: 'supervisor' };
    const edicion = await pedir(usuarios, 'PUT', '/' + id, cambios);
    assert.equal(edicion.codigo, 200);
    assert.equal(edicion.datos.usuario._id, id);
    assert.equal(edicion.datos.usuario.rol, cambios.rol);
    assert.equal(edicion.datos.usuario.nombreUsuario, cambios.nombreUsuario);
    assert.ok(await bcrypt.compare(clave, almacen.porId(id).contraseña));
    const nuevaClave = claveEfimera();
    const rotacion = await pedir(usuarios, 'PUT', '/' + id, { ...cambios, contraseña: nuevaClave });
    assert.equal(rotacion.codigo, 200);
    assert.equal(rotacion.datos.usuario._id, id);
    const hashActual = almacen.porId(id).contraseña;
    assert.ok(await bcrypt.compare(nuevaClave, hashActual));
    assert.equal(await bcrypt.compare(clave, hashActual), false);

    t.mock.method(Usuario.collection, 'findOneAndDelete', async filtro => almacen.eliminar(filtro._id));
    const baja = await pedir(usuarios, 'DELETE', '/' + id);
    assert.equal(baja.codigo, 200);
    assert.equal((await pedir(usuarios, 'GET', '/' + id)).codigo, 404);
});
