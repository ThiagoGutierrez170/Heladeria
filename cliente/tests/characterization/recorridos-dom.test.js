import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boton, clic, elegir, escribir, imagenPng, montar, ruta } from './support/dom.js';
import { activa, completar, factura, formularios, golosina, id, nota, valores } from './support/formularios.js';

for (const rol of ['administrador', 'usuario']) {
    test('T19 acceso directo y edición con el mismo ID como ' + rol, async t => {
        const lectura = 'GET ' + activa + '?vista=detalle';
        const { peticiones } = await montar(t, { inicio: '/nota-activa/' + id, rol,
            respuestas: { ...formularios[1].lecturas, [lectura]: nota } });
        assert.equal(ruta(), '/nota-activa/' + id);
        assert.match(document.body.textContent, /Crema sintética/);
        assert.deepEqual(peticiones.map(p => p.clave), [lectura]);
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
            const { claveOperacion, ...contenido } = despues[0].cuerpo;
            assert.match(claveOperacion, /^[a-f0-9]{32}$/);
            assert.deepEqual(contenido, caso.cuerpo);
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

test('C10 · cambiar el tipo antes del alta descarta cantidades incompatibles', async t => {
    const caso = formularios[0];
    const { peticiones } = await montar(t, { inicio: caso.inicio, respuestas: {
        ...caso.lecturas, [caso.escritura]: {}, 'GET /nota/activas': [],
    } });
    await completar(caso);
    await clic(document.querySelector('form button[value="golosinas"]'));
    assert.match(document.body.textContent, /Caramelo sintético/);
    assert.doesNotMatch(document.body.textContent, /Crema sintética/);
    assert.equal(document.querySelector('form input[type="number"]').value, '');
    await escribir(document.querySelector('form input[type="number"]'), '2');
    await clic(document.querySelector('button[type="submit"]'));
    await clic(document.querySelector('.swal2-confirm'));
    const envio = peticiones.find(p => p.clave === caso.escritura).cuerpo;
    assert.deepEqual([envio.tipo, envio.turno], ['golosinas', 'noche']);
    assert.deepEqual(envio.catalogo, [{ helado_id: golosina._id, cantidad_inicial: 2 }]);
});

for (const caso of formularios.slice(1, 3)) {
    test('C10 · ' + caso.nombre + ' presenta solo productos del tipo fijo', async t => {
        const lectura = 'GET ' + activa + (caso.nombre === 'edición' ? '?vista=edicion' : '');
        const respuestas = { ...caso.lecturas, [lectura]: {
            ...nota, tipo: 'golosinas', catalogo: [{ ...nota.catalogo[0], helado_id: golosina }],
        } };
        await montar(t, { inicio: caso.inicio, respuestas });
        assert.match(document.body.textContent, /Caramelo sintético/);
        assert.doesNotMatch(document.body.textContent, /Crema sintética/);
    });
}

for (const confirmada of [true, false]) {
    test('Alta con respuesta perdida y consulta ' + (confirmada ? 'confirmada' : 'ausente tras baja'), async t => {
        const caso = formularios[0];
        const respuestas = { ...caso.lecturas, [caso.escritura]: new Error('Conexión interrumpida'), 'GET /nota/activas': [] };
        const { peticiones } = await montar(t, { inicio: caso.inicio, respuestas });
        await completar(caso);
        const enviar = () => clic(document.querySelector('button[type="submit"]'));
        const aceptar = () => clic(document.querySelector('.swal2-confirm'));
        await enviar();
        await aceptar();
        const altas = () => peticiones.filter(p => p.clave === caso.escritura);
        const clave = altas()[0].cuerpo.claveOperacion;
        const consulta = 'GET /nota/operaciones/' + clave;
        respuestas[consulta] = confirmada ? { confirmacion: { notaId: id, revision: 0, claveOperacion: clave } }
            : Object.assign(new Error('Ausente'), { response: { status: 404, data: {} } });
        const conciliar = t.mock.method(window, 'confirm', () => false);
        await enviar();
        await aceptar();
        assert.equal(altas().length, 1);
        assert.ok(peticiones.some(p => p.clave === consulta));
        assert.equal(conciliar.mock.callCount(), confirmada ? 0 : 1);
        assert.equal(ruta(), confirmada ? caso.destino : caso.inicio);
        if (!confirmada) assert.deepEqual(valores(), caso.borrador);
    });
}

test('Corregir una finalizada transmite el ID de producto, el cero y la revisión observada', async t => {
    const destino = '/nota/finalizadas/' + id;
    const lectura = { revision: 7, detallesGanancias: [{ nombre: 'Crema', helado_id: 'H',
        cantidadOriginal: 11, cantidadVendida: 9 }] };
    const { peticiones } = await montar(t, { inicio: '/editar-finalizado/' + id, respuestas: {
        ['GET ' + destino + '/detalle']: lectura, ['PUT ' + destino]: {},
    } });
    await clic(boton('Editar'));
    await escribir(document.querySelector('[name="cantidadVendida"]'), '0');
    await clic(boton('Guardar Cambios'));
    const { claveOperacion, ...cuerpo } = peticiones.find(p => p.clave === 'PUT ' + destino).cuerpo;
    assert.match(claveOperacion, /^[a-f0-9]{32}$/);
    assert.deepEqual(cuerpo, { heladoId: 'H', cantidadVendida: 0, revision: 7 });
    await clic(document.querySelector('.swal2-confirm'));
});

const operaciones = [
    { _id: 'A', fecha: '2026-01-15T12:00:00.000Z', productos: [{ helado_id: 'H', cantidad: 2 }] },
    { _id: 'B', fecha: '2026-01-15T13:00:00.000Z', productos: [{ helado_id: 'H', cantidad: 3 }] },
];
const acumulada = { ...nota, recargas: operaciones,
    catalogo: [{ ...nota.catalogo[0], totalRecargado: 5, cantidadTotal: 13 }] };
const finalizada = { revision: 4, vendedor_id: nota.vendedor_id, fecha: '2026-01-15', recargas: operaciones,
    detallesGanancias: [{ helado_id: 'H', nombre: 'Crema sintética', cantidadInicial: 8, totalRecargado: 5,
        cantidadOriginal: 13, cantidadVendida: 13 }] };

for (const [vista, inicio, lectura, datos] of [
    ['activo', '/nota-activa/' + id, 'GET ' + activa + '?vista=detalle', acumulada],
    ['finalizado', '/nota-detalle/' + id, 'GET /nota/finalizadas/' + id + '/detalle', finalizada],
]) {
    test('RF-09 · detalle ' + vista + ' despliega cada recarga y los acumulados', async t => {
        await montar(t, { inicio, respuestas: { [lectura]: datos } });
        assert.doesNotMatch(document.body.textContent, /Recarga 1/);
        const desplegable = document.querySelector('.MuiAccordionSummary-root');
        assert.equal(desplegable.textContent, 'Historial de recargas (2)');
        await clic(desplegable);
        assert.match(document.body.textContent, /Recarga 1 · .*Crema sintética: 2.*Recarga 2 · .*Crema sintética: 3/);
        const filas = Array.from(document.querySelectorAll('[aria-label="Entregas por producto"] tbody td'), td => td.textContent);
        assert.deepEqual(filas, ['Crema sintética', '8', '5', '13']);
    });
}

for (const caso of [formularios[2], formularios[3]]) {
    test('RF-09 · ' + caso.nombre + ' solo presenta acumulados', async t => {
        await montar(t, { inicio: caso.inicio, respuestas: caso.lecturas });
        assert.doesNotMatch(document.body.textContent, /Historial de recargas|Recarga 1/);
    });
}

test('RF-09 · editar corrige una recarga por identidad y exige completar la cantidad', async t => {
    const caso = formularios[1];
    const { peticiones } = await montar(t, { inicio: caso.inicio, respuestas: {
        ...caso.lecturas, ['GET ' + activa + '?vista=edicion']: acumulada, [caso.escritura]: {}, 'GET /nota/activas': [],
    } });
    const primera = () => document.querySelector('[aria-label="Recarga 1, Crema sintética"]');
    await escribir(primera(), '');
    await clic(document.querySelector('button[type="submit"]'));
    assert.equal(peticiones.some(p => p.clave === caso.escritura), false);
    await clic(document.querySelector('.swal2-confirm'));
    await escribir(primera(), '0');
    await clic(document.querySelector('button[type="submit"]'));
    await clic(document.querySelector('.swal2-confirm'));
    assert.deepEqual(peticiones.find(p => p.clave === caso.escritura).cuerpo.correcciones, [
        { recarga_id: 'A', helado_id: 'H', cantidad: 0 }, { recarga_id: 'B', helado_id: 'H', cantidad: 3 },
    ]);
});
