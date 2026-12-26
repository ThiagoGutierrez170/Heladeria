import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { aislarPersistencia, comoRol, solicitar } from '../support/router-aislado.js';
import { resumirVentas, ultimosDias } from '../../src/modules/ventas/resumen.js';
import { liquidar } from '../../src/modules/notas/reglas-nota.js';

const AHORA = new Date('2026-12-25T15:00:00Z');
const item = (id, cantidad_vendida, costo = 1000, precioBase = 1500, precioVenta = 2500, extra) =>
    ({ helado_id: id, nombre: 'Producto ' + id, cantidad_vendida, costo, precioBase, precioVenta, ...extra });
const nota = (catalogo, extra) => ({
    estado: 'finalizado', fechaFinalizacion: '2026-12-25T12:00:00Z', tipo: 'helados', turno: 'dia', catalogo, ...extra,
});

test('calcula las cinco cifras con los precios guardados y coincide con la liquidación', () => {
    const una = nota([item('A', 8, 2, 3, 5), item('B', 2, 10, 15, 20)]);
    const r = resumirVentas([una], AHORA);
    assert.deepEqual(r.totales, {
        notas: 1, unidades: 10, ventas: 80, ingresoBruto: 54, costo: 36, gananciaNegocio: 18, gananciaVendedores: 26,
    });
    const liquidada = structuredClone(una);
    liquidar(liquidada);
    assert.deepEqual([r.totales.ventas, r.totales.ingresoBruto, r.totales.costo],
        [liquidada.totalVenta, liquidada.totalBase, liquidada.totalCosto]);
    for (const [clave, total] of [['ventas', 80], ['ingresoBruto', 54], ['gananciaNegocio', 18]]) {
        assert.deepEqual(r.indicadores[clave],
            { total, promedioDiario: Math.round(total / 7), mejorDia: { fecha: '2026-12-25', importe: total } });
    }
});

test('cada indicador tiene su propio mejor día', () => {
    const r = resumirVentas([
        nota([item('A', 1, 0, 1, 100)], { fechaFinalizacion: '2026-12-23T12:00:00Z' }),
        nota([item('A', 1, 0, 50, 60)], { fechaFinalizacion: '2026-12-24T12:00:00Z' }),
        nota([item('A', 1, 1, 40, 40)]),
    ], AHORA);
    assert.deepEqual(['ventas', 'ingresoBruto', 'gananciaNegocio'].map(c => r.indicadores[c].mejorDia.fecha),
        ['2026-12-23', '2026-12-24', '2026-12-24']);
});

test('cuenta el día de finalización, no el de apertura, y sin esa fecha no la ubica', () => {
    const r = resumirVentas([
        nota([item('A', 2)], { createdAt: '2026-12-01T12:00:00Z' }), // Abierta antes, cerrada hoy.
        nota([item('A', 3)], { fechaFinalizacion: undefined, createdAt: '2026-12-25T12:00:00Z', updatedAt: '2026-12-25T12:00:00Z' }),
    ], AHORA);
    assert.deepEqual([r.totales.notas, r.totales.unidades, r.dias.at(-1).unidades], [1, 2, 2]);
});

test('usa la cantidad vendida vigente: ni las devoluciones ni las recargas se suman aparte', () => {
    const una = nota([item('A', 7, 1, 2, 3, { cantidad_inicial: 8, cantidad_devuelta: 4 })], {
        recargas: [{ productos: [{ helado_id: 'A', cantidad: 3 }] }],
    });
    assert.equal(resumirVentas([una], AHORA).totales.unidades, 7);
    una.catalogo[0].cantidad_vendida = 5; // Corrección posterior de la finalizada.
    assert.deepEqual([resumirVentas([una], AHORA).totales.unidades, resumirVentas([una], AHORA).totales.ventas], [5, 15]);
});

test('el día se corta a la medianoche de Asunción y abarca 7 días con hoy', () => {
    // 02:30 UTC del 25 todavía es 24 en Paraguay (UTC-3).
    assert.deepEqual(ultimosDias(new Date('2026-12-25T02:30:00Z')).slice(-2), ['2026-12-23', '2026-12-24']);
    assert.deepEqual(ultimosDias(new Date('2027-01-02T12:00:00Z'))[0], '2026-12-27');

    const de = fechaFinalizacion => nota([item('A', 1)], { fechaFinalizacion });
    const r = resumirVentas([
        de('2026-12-19T03:00:00Z'), // 19/12 00:00 local: entra
        de('2026-12-19T02:59:59Z'), // 18/12 23:59 local: queda fuera
        de('2026-12-25T02:59:59Z'), // 24/12 23:59 local
        de('2026-12-26T03:00:00Z'), // mañana: queda fuera
    ], AHORA);
    assert.deepEqual([r.desde, r.hasta, r.dias.length, r.totales.notas], ['2026-12-19', '2026-12-25', 7, 2]);
    assert.deepEqual(r.dias.map(d => d.notas), [1, 0, 0, 0, 0, 1, 0]);
});

test('no cuenta notas activas y sin ventas devuelve los 7 días en cero', () => {
    const r = resumirVentas([nota([item('A', 5)], { estado: 'activo' })], AHORA);
    assert.deepEqual([r.totales.notas, r.totales.ventas, r.productos.length], [0, 0, 0]);
    assert.ok(Object.values(r.indicadores).every(i => i.total === 0 && i.promedioDiario === 0 && i.mejorDia === null));
    assert.equal(r.dias.length, 7);
    assert.ok(r.dias.every(d => d.ventas === 0 && d.notas === 0));
});

test('los 5 más vendidos, por tipo y por turno', () => {
    const r = resumirVentas([
        nota(['A', 'B', 'C', 'D', 'E', 'F'].map((id, i) => item(id, i + 1))),
        nota([item('A', 10), item('G', 0)], { turno: 'noche' }),
        nota([item('Z', 4)], { tipo: 'golosinas', turno: 'noche' }),
    ], AHORA);
    assert.deepEqual(r.productos.map(p => [p.id, p.unidades]), [['A', 11], ['F', 6], ['E', 5], ['D', 4], ['Z', 4]]);
    assert.deepEqual([r.porTipo.helados.unidades, r.porTipo.golosinas.unidades], [31, 4]);
    assert.deepEqual([r.porTurno.dia.notas, r.porTurno.noche.notas, r.porTurno.noche.unidades], [1, 2, 14]);
    assert.equal(r.porTipo.helados.ventas + r.porTipo.golosinas.ventas, r.totales.ventas);
});

test('un renglón sin precios guardados cuenta unidades, no inventa importes y se avisa', () => {
    const r = resumirVentas([nota([item('A', 3, null, null, null)])], AHORA);
    assert.deepEqual([r.totales.unidades, r.totales.ventas, r.totales.gananciaNegocio, r.renglonesSinPrecios], [3, 0, 0, 1]);
});

// Un test por rol: comoRol sustituye el entorno y solo puede usarse una vez en cada uno.
for (const rol of ['administrador', 'usuario']) {
    test('API · ' + rol + ' consulta solo finalizadas, sin filtrar por creador', async t => {
        aislarPersistencia(t);
        const { default: router } = await import('../../src/modules/ventas/ventas.routes.js');
        const { default: Nota } = await import('../../src/modules/notas/nota.models.js');
        const filtros = [];
        t.mock.method(Nota.collection, 'find', filtro => {
            filtros.push(filtro);
            return { toArray: async () => [{ ...nota([item(new mongoose.Types.ObjectId(), 2)]), fechaFinalizacion: new Date() }] };
        });
        const conteos = [];
        t.mock.method(Nota.collection, 'countDocuments', async filtro => { conteos.push(filtro); return 3; });
        const res = await (await comoRol(t, rol))(router, 'GET', '/resumen?creador=otro');
        assert.equal(res.codigo, 200);
        assert.deepEqual([res.datos.totales.unidades, res.datos.dias.length], [2, 7]);
        assert.deepEqual(filtros.map(f => Object.keys(f).sort()), [['estado', 'fechaFinalizacion']]);
        assert.equal(filtros[0].estado, 'finalizado');
        assert.deepEqual(conteos, [{ estado: 'finalizado', fechaFinalizacion: null }]);
        assert.equal(res.datos.notasSinFecha, 3);
    });
}

test('API · supervisor y peticiones sin sesión no llegan a las notas', async t => {
    aislarPersistencia(t); // Falla si se consulta cualquier colección de negocio.
    const { default: router } = await import('../../src/modules/ventas/ventas.routes.js');
    assert.equal((await solicitar(router, 'GET', '/resumen')).codigo, 401);
    const res = await (await comoRol(t, 'supervisor'))(router, 'GET', '/resumen');
    assert.equal(res.codigo, 403);
    assert.deepEqual(Object.keys(res.datos), ['error']);
});

test('API · un fallo de lectura responde 500 sin detalles internos', async t => {
    aislarPersistencia(t);
    const { default: router } = await import('../../src/modules/ventas/ventas.routes.js');
    const { default: Nota } = await import('../../src/modules/notas/nota.models.js');
    t.mock.method(Nota.collection, 'find', () => ({ toArray: async () => { throw new Error('secreto'); } }));
    t.mock.method(Nota.collection, 'countDocuments', async () => 0);
    const res = await (await comoRol(t, 'usuario'))(router, 'GET', '/resumen');
    assert.equal(res.codigo, 500);
    assert.doesNotMatch(JSON.stringify(res.datos), /secreto/);
});
