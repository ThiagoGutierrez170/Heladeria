import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aislarPersistencia, comoRol, solicitar } from '../support/router-aislado.js';
import { historia, liquidacion, producto } from './lecturas-historial.js';
import { H1, N, V, preparar } from './persistencia-notas.js';

const generales = [
    ['GET', '/operaciones/consulta'], ['GET', '/activas'], ['GET', '/activas/' + N], ['POST', '/'],
    ['PUT', '/activas/' + N], ['PUT', '/recargar/' + N], ['PUT', '/activas/' + N + '/finalizar'],
    ['GET', '/finalizadas'], ['GET', '/finalizadas/' + N + '/detalle'], ['GET', '/finalizadas/' + N + '/factura'],
    ['PUT', '/finalizadas/' + N], ['DELETE', '/' + N],
];
const supervision = [['GET', '/finalizadas/supervisor'], ['GET', '/finalizadas/' + N + '/detalle-supervisor']];

for (const actor of ['ausente', 'vencida', 'revocada', 'supervisor', 'usuario']) {
    test('D02 · rechazos de notas con sesión o rol ' + actor, async t => {
        aislarPersistencia(t);
        const { default: router } = await import('../../src/modules/notas/nota.routes.js');
        const sesionInvalida = ['ausente', 'vencida', 'revocada'].includes(actor);
        const pedir = actor === 'ausente' ? (r, m, u, body) => solicitar(r, m, u, { body })
            : await comoRol(t, sesionInvalida ? 'administrador' : actor, { vencida: actor === 'vencida' });
        if (actor === 'revocada') {
            const { default: Sesion } = await import('../../src/modules/auth/sesion.models.js');
            t.mock.method(Sesion.collection, 'findOne', async () => null);
        }
        const rutas = sesionInvalida ? [...generales, ...supervision] : actor === 'usuario' ? supervision : generales;
        for (const [metodo, ruta] of rutas) {
            const res = await pedir(router, metodo, ruta, { rol: 'administrador', playa: 'Evento' });
            assert.equal(res.codigo, sesionInvalida ? 401 : 403, metodo + ' ' + ruta);
            assert.deepEqual(Object.keys(res.datos), ['error']);
        }
        // El arnés falla si el handler toca una colección de negocio, incluso si captura el error.
    });
}

test('D02 · una finalizada rechaza lectura activa, edición, recarga y segundo cierre', async t => {
    const db = await preparar(t, { notas: [liquidacion()] });
    const antes = db.leer();
    for (const [metodo, ruta, body] of [
        ['GET', '/activas/' + N], ['PUT', '/activas/' + N, { clima: 'lluvia' }],
        ['PUT', '/recargar/' + N, { recargas: { [H1]: 2 } }],
        ['PUT', '/activas/' + N + '/finalizar', { devoluciones: { [H1]: 1 } }],
    ]) {
        assert.equal((await db.pedir(metodo, ruta, body)).codigo, 404);
        assert.deepEqual(db.leer(), antes);
    }
});

for (const rol of ['administrador', 'usuario', 'supervisor']) {
    test('D02 · listados y lectura por ID en dos playas como ' + rol, async t => {
        const segunda = '000000000000000000000012';
        const activa = '000000000000000000000013';
        const segundoVendedor = '000000000000000000000021';
        const vendedores = [{ _id: V, nombre: 'Ada', apellido: 'Prueba' },
            { _id: segundoVendedor, nombre: 'Leo', apellido: 'Prueba' }];
        const db = await historia(t, { rol, vendedores, notas: [
            liquidacion(), liquidacion({ _id: segunda, playa: 'San José', vendedor_id: segundoVendedor }),
            liquidacion({ _id: activa, estado: 'activo', vendedor_id: V }),
        ] });
        const vistas = rol === 'usuario' ? [false] : rol === 'supervisor' ? [true] : [false, true];
        for (const supervisor of vistas) {
            const ruta = '/finalizadas' + (supervisor ? '/supervisor' : '');
            const lista = await db.get(ruta);
            assert.equal(lista.codigo, 200);
            assert.equal(lista.datos.totalRecords, 2);
            assert.deepEqual(lista.datos.notas.map(n => n.vendedor_id._id).sort(), [V, segundoVendedor]);
            assert.deepEqual(lista.datos.notas.map(n => n.playa).sort(), ['Evento', 'San José']);
            const sufijos = supervisor ? ['detalle-supervisor'] : ['detalle', 'factura'];
            for (const sufijo of sufijos) {
                for (const id of [N, segunda]) {
                    assert.equal((await db.get('/finalizadas/' + id + '/' + sufijo)).codigo, 200);
                }
                assert.equal((await db.get('/finalizadas/' + activa + '/' + sufijo)).codigo, 404);
            }
        }
    });
}

test('D02 · detalle supervisor excluye costo y base aun cuando cambia el precio de venta', async t => {
    const db = await historia(t, { rol: 'supervisor', maestro: { ...producto, precioVenta: 7 } });
    const { codigo, datos } = await db.detalle('detalle-supervisor');
    assert.equal(codigo, 200);
    assert.deepEqual(Object.keys(datos).sort(), ['clima', 'detallesVenta', 'fecha', 'playa', 'totalGeneralVenta', 'vendedor']);
    assert.deepEqual(datos.detallesVenta, [{
        nombre: producto.nombre, imagen: producto.imagen, cantidadVendida: 8, subtotalVenta: 40,
    }]);
    assert.equal(datos.totalGeneralVenta, 40);
    // Del renglón, la base entrega al supervisor solo producto, vendidas y precio de venta.
    assert.deepEqual(db.consultas.find(c => c.op === 'nota').projection, Object.fromEntries(
        ['vendedor_id', 'playa', 'clima', 'createdAt', 'totalVenta', 'catalogo.helado_id',
            'catalogo.nombre', 'catalogo.cantidad_vendida', 'catalogo.precioVenta'].map(campo => [campo, 1])));
});

test('Errores de persistencia conservan el contrato público en los tres módulos', async t => {
    aislarPersistencia(t);
    const pedir = await comoRol(t, 'usuario');
    for (const nombre of ['nota', 'helado', 'vendedor']) {
        const { default: Modelo } = await import('../../src/modules/' + { nota: 'notas', helado: 'productos', vendedor: 'vendedores', usuario: 'usuarios' }[nombre] + '/' + nombre + '.models.js');
        const { default: router } = await import('../../src/modules/' + { nota: 'notas', helado: 'productos', vendedor: 'vendedores', usuario: 'usuarios' }[nombre] + '/' + nombre + '.routes.js');
        t.mock.method(Modelo.collection, 'find', () => { throw new Error('fallo interno sintético'); });
        const res = await pedir(router, 'GET', nombre === 'nota' ? '/activas' : '/');
        assert.equal(res.codigo, 500);
        assert.equal(typeof res.datos.error, 'string');
        assert.equal(res.datos.detalle, 'No se pudo completar la operación.');
        assert.ok(!JSON.stringify(res.datos).includes('fallo interno sintético'));
    }
});
