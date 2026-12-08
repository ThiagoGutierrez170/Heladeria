import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boton, clic, elegir, escribir, imagenPng, montar, ruta } from './support/dom.js';
import { activa, completar, factura, formularios, id, nota, valores } from './support/formularios.js';

for (const rol of ['administrador', 'usuario']) {
    test('T19 acceso directo y edición con el mismo ID como ' + rol, async t => {
        const { peticiones } = await montar(t, { inicio: '/nota-activa/' + id, rol, respuestas: formularios[1].lecturas });
        assert.equal(ruta(), '/nota-activa/' + id);
        assert.match(document.body.textContent, /Crema sintética/);
        assert.deepEqual(peticiones.map(p => p.clave), ['GET ' + activa]);
        await clic(boton('Editar'));
        assert.equal(ruta(), formularios[1].inicio);
        assert.deepEqual(valores(), formularios[1].inicial);
        assert.deepEqual(peticiones.slice(1).map(p => p.clave).sort(), Object.keys(formularios[1].lecturas).sort());
    });
}
test('T19 sin token llega al formulario de login desde la ruta protegida', async t => {
    await montar(t, { inicio: '/nota-activa/' + id, token: false });
    assert.equal(ruta(), '/login');
    assert.equal(document.querySelector('h1').textContent, 'Iniciar Sesión');
    assert.ok(document.querySelector('input[type="password"]'));
});

for (const caso of formularios) {
    for (const falla of [false, true]) {
        test('T20 ' + caso.nombre + (falla ? ' con rechazo' : ' con éxito'), async t => {
            const error = Object.assign(new Error('Rechazo sintético'), { response: { status: 422, data: { error: 'Error de prueba' } } });
            const respuestas = { ...caso.lecturas, [caso.escritura]: falla ? error : {} };
            const lecturaDestino = caso.destino.startsWith('/factura') ? 'GET /nota/finalizadas/' + id + '/factura' : 'GET /nota/activas';
            if (!falla) respuestas[lecturaDestino] = caso.destino.startsWith('/factura') ? factura : [];
            const { peticiones } = await montar(t, { inicio: caso.inicio, respuestas });
            assert.deepEqual(peticiones.map(p => p.clave).sort(), Object.keys(caso.lecturas).sort());
            assert.deepEqual(valores(), caso.inicial);
            await completar(caso);
            assert.deepEqual(valores(), caso.borrador);
            const antes = peticiones.length;
            await clic(document.querySelector('button[type="submit"]'));
            const popup = document.querySelector('.swal2-popup');
            assert.ok(popup);
            assert.ok(popup.querySelector(falla ? '.swal2-error' : '.swal2-success'));
            assert.ok(popup.textContent.includes(falla ? caso.fallo : caso.exito), popup.textContent);
            await clic(popup.querySelector('.swal2-confirm'));
            assert.equal(ruta(), falla ? caso.inicio : caso.destino);
            const despues = peticiones.slice(antes);
            assert.deepEqual(despues.map(p => p.clave), falla ? [caso.escritura] : [caso.escritura, lecturaDestino]);
            assert.deepEqual(despues[0].cuerpo, caso.cuerpo);
            if (falla) {
                assert.deepEqual(valores(), caso.borrador);
                assert.equal(document.querySelector('button[type="submit"]').disabled, false);
            }
        });
    }
}

for (const accion of ['Detalle', 'Ver Detalle', 'Factura']) {
    const supervisor = accion === 'Ver Detalle';
    test('T21 registro, filtros y ' + accion + (supervisor ? ' de supervisor (T19)' : ' general'), async t => {
        const inicio = supervisor ? '/S-registro-finalizados' : '/registro-finalizados';
        const endpoint = 'GET /nota/finalizadas' + (supervisor ? '/supervisor' : '');
        const sinFiltro = '&limit=20&playa=&startDate=&endDate=';
        const primera = endpoint + '?page=1' + sinFiltro;
        const segunda = endpoint + '?page=2' + sinFiltro;
        const filtrada = endpoint + '?page=1&limit=20&playa=Evento&startDate=2026-01-01&endDate=2026-01-31';
        const fila = (codigo, nombre) => ({ notas: [{ _id: codigo, vendedor_id: { nombre }, playa: 'Evento', createdAt: '2026-01-02' }], totalPages: 2 });
        const esFactura = accion === 'Factura';
        const destino = (esFactura ? '/factura/' : supervisor ? '/S-detalle-nota/' : '/nota-detalle/') + id;
        const detalle = 'GET /nota/finalizadas/' + id + (esFactura ? '/factura' : supervisor ? '/detalle-supervisor' : '/detalle');
        const { peticiones } = await montar(t, { inicio, rol: supervisor ? 'supervisor' : 'administrador', respuestas: {
            [primera]: fila('otra-1', 'Primera'), [segunda]: fila('otra-2', 'Segunda'), [filtrada]: fila(id, 'Filtrada'),
            [detalle]: esFactura ? factura : { ...nota, vendedor: nota.vendedor_id, detallesVenta: [], fecha: '2026-01-02' },
        } });
        assert.match(document.body.textContent, supervisor ? /Control de Ventas/ : /Registro de Notas Finalizadas/);
        assert.match(document.body.textContent, /Primera/);
        await clic(boton('2'));
        assert.match(document.body.textContent, /Segunda/);
        await elegir(0, 'Evento');
        await escribir(document.querySelector('[name="startDate"]'), '2026-01-01');
        await escribir(document.querySelector('[name="endDate"]'), '2026-01-31');
        assert.deepEqual(peticiones.map(p => p.clave), [primera, segunda]);
        await clic(boton('Filtrar'));
        assert.equal(document.querySelector('button[aria-current="true"]').textContent, '1');
        assert.match(document.body.textContent, /Filtrada/);
        await clic(boton(accion));
        assert.equal(ruta(), destino);
        assert.match(document.body.textContent, /Vera Prueba/);
        assert.deepEqual(peticiones.map(p => p.clave), [primera, segunda, filtrada, detalle]);
        if (esFactura) {
            const url = 'data:image/png;base64,AA==';
            const conversion = t.mock.method(imagenPng, 'toPng', async () => url);
            const descargas = [];
            t.mock.method(window.HTMLAnchorElement.prototype, 'click', function () {
                descargas.push([this.download, this.href]);
            });
            await clic(boton('Descargar Imagen'));
            assert.equal(conversion.mock.callCount(), 1);
            assert.equal(conversion.mock.calls[0].arguments[0], document.querySelector('#area-factura'));
            assert.deepEqual(descargas, [['factura-' + id + '.png', url]]);
        }
    });
}
