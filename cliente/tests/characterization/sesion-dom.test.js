import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act } from 'react';
import { boton, clic, escribir, imagenPng, montar, ruta, tokenPrueba } from './support/dom.js';
import { activa, completar, factura, formularios, id, nota, valores } from './support/formularios.js';

const verificar = 'GET /sesiones/verificar-sesion';
const logout = 'POST /sesiones/logout';
const rechazo = status => Object.assign(new Error('Respuesta de prueba'), { response: { status, data: {} } });

test('Reapertura verifica el Bearer persistente y descarta el rol local', async t => {
    const token = tokenPrueba();
    const { sesiones, remontar, peticiones, api } = await montar(t, { inicio: '/usuarios', token, rol: 'usuario' });
    await remontar();
    assert.deepEqual(sesiones.map(s => [s.clave, s.bearer]), Array(2).fill([verificar, 'Bearer ' + token]));
    assert.match(document.body.textContent, /Acceso prohibido/);
    assert.equal(localStorage.getItem('token'), token);
    for (const [url, config] of [
        ['https://externo.invalid/api/datos'], ['//externo.invalid/api/datos'],
        ['/../fuera'], ['/datos', { baseURL: 'https://externo.invalid/api' }],
    ]) await assert.rejects(() => api.get(url, config), /no autorizado/);
    assert.equal(peticiones.length, 0);
});

test('Login conserva campos ante fallo de red y verifica la sesión emitida', async t => {
    const token = tokenPrueba();
    const login = 'POST /sesiones/login';
    const respuestas = { [login]: Error('sin conexión') };
    const { sesiones } = await montar(t, { inicio: '/login', token: false, respuestas });
    const [correo, clave] = document.querySelectorAll('input');
    await escribir(correo, 'prueba@example.invalid');
    await escribir(clave, 'sintética');
    await clic(boton('Ingresar'));
    assert.match(document.body.textContent, /Servicio no disponible/);
    assert.equal(clave.value, 'sintética');
    respuestas[login] = { token, usuario: { rol: 'supervisor' } };
    await clic(boton('Ingresar'));
    assert.equal(localStorage.getItem('token'), token);
    assert.equal(localStorage.getItem('rol'), null);
    assert.equal(sesiones[0].bearer, undefined);
    assert.equal(sesiones.at(-1).bearer, 'Bearer ' + token);
    assert.equal(ruta(), '/');
});

test('Logout remoto bloquea las vistas, sobrevive a la recarga y permite reintentar', async t => {
    const respuestas = { [logout]: Error('sin conexión') };
    const { sesiones, remontar, peticiones } = await montar(t, { inicio: '/logout', respuestas });
    assert.match(document.body.textContent, /No se pudo confirmar el cierre/);
    await remontar();
    assert.match(document.body.textContent, /No se pudo confirmar el cierre/);
    respuestas[logout] = {};
    await clic(boton('Reintentar'));
    assert.equal(ruta(), '/login');
    for (const key of ['token', 'rol', 'cierrePendiente']) assert.equal(localStorage.getItem(key), null);
    assert.ok(sesiones.filter(s => s.clave === logout).every(s => s.bearer.startsWith('Bearer ')));
    assert.equal(peticiones.length, 0);
});

test('Verificación indisponible bloquea lectura y permite recuperar el enlace original', async t => {
    const respuestas = { [verificar]: rechazo(503), ['GET ' + activa + '?vista=detalle']: nota };
    const { peticiones } = await montar(t, { inicio: '/nota-activa/' + id, respuestas });
    assert.match(document.body.textContent, /No se pudo verificar/);
    assert.equal(peticiones.length, 0);
    delete respuestas[verificar];
    await clic(boton('Reintentar'));
    assert.match(document.body.textContent, /Crema sintética/);
});

test('Expiración o revocación durante el uso limpia el acceso privado', async t => {
    const { api } = await montar(t, { inicio: '/nota-activa/' + id, respuestas: {
        ['GET ' + activa + '?vista=detalle']: nota, 'GET /helado': rechazo(401),
    } });
    await act(async () => { await assert.rejects(api.get('/helado')); });
    assert.equal(localStorage.getItem('token'), null);
    assert.equal(ruta(), '/login');
    assert.match(document.body.textContent, /sesión ha expirado/);
    assert.doesNotMatch(document.body.textContent, /Crema sintética/);
});

test('La sesión caducada no monta la pantalla privada', async t => {
    const { peticiones } = await montar(t, { inicio: '/usuarios', token: tokenPrueba(1), rol: 'administrador' });
    assert.equal(ruta(), '/login');
    assert.equal(peticiones.length, 0);
});

for (const estado of [403, 503]) {
    test('Un rechazo ' + estado + ' conserva la edición introducida', async t => {
        const caso = formularios[1];
        await montar(t, { inicio: caso.inicio, respuestas: { ...caso.lecturas, [caso.escritura]: rechazo(estado) } });
        await completar(caso);
        await clic(document.querySelector('button[type="submit"]'));
        await clic(document.querySelector('.swal2-confirm'));
        assert.equal(ruta(), caso.inicio);
        assert.deepEqual(valores(), caso.borrador);
        assert.match(document.body.textContent, estado === 403 ? /Acceso prohibido/ : /No se pudo conectar/);
        assert.ok(localStorage.getItem('token'));
    });
}

test('Supervisor ve el producto, sus unidades y el total histórico sin subtotal nulo', async t => {
    const { peticiones, remontar } = await montar(t, { rol: 'supervisor', inicio: '/S-detalle-nota/' + id,
        respuestas: { ['GET /nota/finalizadas/' + id + '/detalle-supervisor']: {
            vendedor: {}, fecha: '2026-01-01', detallesVenta: [{ nombre: 'Crema', cantidadVendida: 8, subtotalVenta: null }],
            totalGeneralVenta: 40,
        } } });
    assert.deepEqual(Array.from(document.querySelectorAll('tbody td'), c => c.textContent), ['Crema', '8']);
    assert.match(document.body.textContent, /40 Gs/);
    assert.doesNotMatch(document.body.textContent, /Subtotal|Costo|Ganancia|Editar|Eliminar/);
    assert.equal(peticiones.length, 1);
    await act(async () => {
        localStorage.removeItem('token');
        window.dispatchEvent(new window.Event('storage'));
    });
    await remontar();
    assert.equal(ruta(), '/login');
});

for (const inicio of ['/factura/' + id, '/agregar-nota', '/helados']) {
    test('Supervisor no monta ' + inicio, async t => {
        const { peticiones } = await montar(t, { inicio, rol: 'supervisor' });
        assert.match(document.body.textContent, /Acceso prohibido/);
        assert.equal(peticiones.length, 0);
    });
}

for (const [inicio, lista, baja, rol] of [
    ['/helados', '/helado/', '/helado/H', 'administrador'],
    ['/vendedores', '/vendedor/', '/vendedor/H', 'usuario'],
    ['/nota-activa/' + id, activa, '/nota/' + id, 'usuario'],
]) {
    test('Cancelar y confirmar la baja desde ' + inicio, async t => {
        const maestro = { _id: 'H', nombre: 'Crema', estado: true, precioBase: 3, precioVenta: 5, costo: 2 };
        const { peticiones } = await montar(t, { inicio, rol, respuestas: {
            ['GET ' + lista + (lista === activa ? '?vista=detalle' : '')]: lista === activa ? nota : [maestro], ['DELETE ' + baja]: {}, 'GET /nota/activas': [],
        } });
        const eliminar = () => document.querySelector('button[aria-label="Eliminar"]') || boton('Eliminar');
        for (const confirmar of [false, true]) {
            await clic(eliminar());
            assert.ok(document.querySelector('.swal2-warning'));
            assert.ok(!peticiones.some(p => p.clave.startsWith('DELETE')));
            await clic(document.querySelector(confirmar ? '.swal2-confirm' : '.swal2-cancel'));
        }
        const bajas = peticiones.filter(p => p.clave === 'DELETE ' + baja);
        assert.equal(bajas.length, 1);
        if (lista === activa) assert.deepEqual(bajas[0].cuerpo, { revision: nota.revision });
        if (document.querySelector('.swal2-confirm')) await clic(document.querySelector('.swal2-confirm'));
    });
}

test('Cancelar y confirmar la baja de una finalizada envía la revisión observada', async t => {
    const baja = 'DELETE /nota/' + id;
    const { peticiones } = await montar(t, { inicio: '/nota-detalle/' + id, respuestas: {
        ['GET /nota/finalizadas/' + id + '/detalle']: { revision: 7, detallesGanancias: [], recargas: [] },
        [baja]: {},
        'GET /nota/finalizadas?page=1&limit=20&playa=&startDate=&endDate=': { notas: [], totalPages: 1 },
    } });
    for (const confirmar of [false, true]) {
        await clic(boton('Eliminar Nota'));
        assert.ok(document.querySelector('.swal2-warning'));
        assert.ok(!peticiones.some(p => p.clave === baja));
        await clic(document.querySelector(confirmar ? '.swal2-confirm' : '.swal2-cancel'));
    }
    const bajas = peticiones.filter(p => p.clave === baja);
    assert.equal(bajas.length, 1);
    assert.deepEqual(bajas[0].cuerpo, { revision: 7 });
    await clic(document.querySelector('.swal2-confirm'));
    assert.equal(ruta(), '/registro-finalizados');
});

test('El menú cierra la sesión remota presentada', async t => {
    const token = tokenPrueba();
    const { sesiones } = await montar(t, { inicio: '/nota-activa/' + id, token,
        respuestas: { ['GET ' + activa + '?vista=detalle']: nota, [logout]: {} } });
    await clic(document.querySelector('button[aria-label="Menú de sesión"]'));
    await clic(document.querySelector('[role="menuitem"]'));
    assert.deepEqual(sesiones.map(s => [s.clave, s.bearer]), [[verificar, 'Bearer ' + token], [logout, 'Bearer ' + token]]);
    assert.equal(ruta(), '/login');
    assert.equal(localStorage.getItem('token'), null);
});

test('Usuario gestiona el producto sin botón de baja definitiva', async t => {
    await montar(t, { inicio: '/helados', rol: 'usuario', respuestas: {
        'GET /helado/': [{ _id: 'H', nombre: 'Crema', estado: true, precioBase: 3, precioVenta: 5, costo: 2 }],
    } });
    assert.ok(document.querySelector('button[aria-label="Editar"]'));
    assert.equal(document.querySelector('button[aria-label="Recargar Stock"]'), null);
    assert.equal(document.querySelector('button[aria-label="Eliminar"]'), null);
});

test('Una conversión de factura terminada tras salir no dispara una descarga', async t => {
    await montar(t, { inicio: '/factura/' + id, respuestas: { ['GET /nota/finalizadas/' + id + '/factura']: factura } });
    let terminar;
    t.mock.method(imagenPng, 'toPng', () => new Promise(resolve => { terminar = resolve; }));
    const descarga = t.mock.method(window.HTMLAnchorElement.prototype, 'click', () => {});
    await clic(boton('Descargar Imagen'));
    assert.equal(boton('Generando factura…').disabled, true);
    await act(async () => {
        localStorage.removeItem('token');
        window.dispatchEvent(new window.Event('storage'));
    });
    await act(async () => terminar('data:image/png;base64,AA=='));
    assert.equal(ruta(), '/login');
    assert.equal(descarga.mock.callCount(), 0);
    assert.equal(document.querySelector('.swal2-popup')?.textContent, undefined);
});

test('El transporte Fetch de Axios dirige el Bearer a /api y rechaza redirecciones', async t => {
    const token = tokenPrueba();
    const { api } = await montar(t, { inicio: '/usuarios', rol: 'usuario', token });
    const transporte = t.mock.method(globalThis, 'fetch', async request => {
        assert.equal(request.url, 'https://fixture.invalid/api/helado');
        assert.equal(request.headers.get('Authorization'), 'Bearer ' + token);
        assert.equal(request.redirect, 'error');
        return new Response('[]', { headers: { 'Content-Type': 'application/json' } });
    });
    const { data } = await api.get('/helado', { adapter: 'fetch' });
    assert.deepEqual(data, []);
    assert.equal(transporte.mock.callCount(), 1);
});
