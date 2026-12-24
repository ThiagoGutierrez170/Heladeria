import assert from 'node:assert/strict';
import { test } from 'node:test';
import { historia, liquidacion } from './lecturas-historial.js';
import { cantidades, H1, H2, linea, N, nota, preparar } from './persistencia-notas.js';

const activa = '/activas/' + N;
const recarga = '/recargar/' + N;
const entregaA = { claveOperacion: 'a', revision: 0, recargas: { [H1]: 2, [H2]: 4 } };
const entregaB = { claveOperacion: 'b', revision: 1, recargas: { [H1]: 3, [H2]: 0 } };
const acumulados = datos => datos.catalogo.map(i => [i.cantidad_inicial, i.totalRecargado, i.cantidadTotal]);
const identidad = doc => doc.recargas.map(r => [r._id, r.fecha, r.productos.map(p => p.helado_id)]);

// T34: 10 de H1 al abrir. A entrega H1 y H2 (nuevo), B vuelve a entregar H1.
async function entregadas(t) {
    const db = await preparar(t, { notas: [nota([linea(H1, 10)])] });
    const antes = Date.now();
    for (const cuerpo of [entregaA, entregaB]) assert.equal((await db.solicitar('PUT', recarga, cuerpo)).codigo, 200);
    for (const { fecha } of db.leer().recargas) {
        assert.ok(Date.parse(fecha) >= antes && Date.parse(fecha) <= Date.now());
    }
    return db;
}

const corregir = (db, cambios, campos = {}) => db.solicitar('PUT', activa, {
    claveOperacion: 'corregir', revision: 2,
    correcciones: cambios.map(([i, helado_id, cantidad]) => ({ recarga_id: db.leer().recargas[i]._id, helado_id, cantidad })),
    ...campos,
});

test('T34/T35 · operaciones individuales, producto nuevo con inicial cero y reintento', async t => {
    const db = await entregadas(t);
    const guardada = db.leer();
    assert.equal(new Set(guardada.recargas.map(r => r._id)).size, 2);
    assert.deepEqual(guardada.recargas.map(r => r.productos), [
        [{ helado_id: H1, cantidad: 2 }, { helado_id: H2, cantidad: 4 }],
        [{ helado_id: H1, cantidad: 3 }],
    ]);
    const { datos } = await db.solicitar('GET', activa);
    assert.deepEqual(acumulados(datos), [[10, 5, 15], [0, 4, 4]]);
    assert.equal((await db.solicitar('PUT', recarga, entregaA)).codigo, 200);
    assert.deepEqual(db.leer(), guardada);
    // Misma cantidad con intención nueva: otra operación.
    const otra = { ...entregaB, claveOperacion: 'c', revision: 2 };
    assert.equal((await db.solicitar('PUT', recarga, otra)).codigo, 200);
    assert.deepEqual(cantidades(db.leer(), H1), [2, 3, 3]);
});

test('C14 · corregir conserva identidad y fecha, también ante reintentos, y liquida lo vigente', async t => {
    const db = await entregadas(t);
    const original = identidad(db.leer());
    const respuesta = await corregir(db, [[0, H1, 1], [0, H2, 0]]);
    assert.equal(respuesta.codigo, 200);
    assert.equal('recargas' in respuesta.datos.nota, false);
    const corregida = db.leer();
    assert.deepEqual(identidad(corregida), original);
    assert.deepEqual(acumulados((await db.solicitar('GET', activa)).datos), [[10, 4, 14], [0, 0, 0]]);
    // Repetir la corrección o la recarga original no vuelve a aplicar nada.
    assert.equal((await corregir(db, [[0, H1, 1], [0, H2, 0]])).codigo, 200);
    assert.equal((await db.solicitar('PUT', recarga, entregaA)).codigo, 200);
    assert.deepEqual(db.leer(), corregida);
    const cierre = { claveOperacion: 'cierre', revision: 3, devoluciones: { [H1]: 2, [H2]: 0 } };
    assert.equal((await db.solicitar('PUT', activa + '/finalizar', cierre)).codigo, 200);
    const final = db.leer();
    assert.deepEqual(final.catalogo.map(i => i.cantidad_vendida), [12, 0]);
    assert.deepEqual([final.totalCosto, final.totalBase, final.totalVenta], [24, 36, 60]);
    assert.deepEqual(identidad(final), original);
    // La corrección de vendidas admite hasta lo entregado, incluidas las recargas.
    const vendidas = { claveOperacion: 'v', revision: 4, heladoId: H1, cantidadVendida: 15 };
    assert.equal((await db.solicitar('PUT', '/finalizadas/' + N, vendidas)).codigo, 400);
    assert.equal((await db.solicitar('PUT', '/finalizadas/' + N, { ...vendidas, cantidadVendida: 14 })).codigo, 200);
    assert.deepEqual(db.leer().recargas, final.recargas);
});

test('T36 · el cierre con varias recargas conserva las operaciones', async t => {
    const db = await entregadas(t);
    const antes = db.leer().recargas;
    const cierre = { claveOperacion: 'cierre', revision: 2, devoluciones: { [H1]: 3, [H2]: 4 } };
    assert.equal((await db.solicitar('PUT', activa + '/finalizar', cierre)).codigo, 200);
    const final = db.leer();
    assert.deepEqual(final.catalogo.map(i => i.cantidad_vendida), [12, 0]);
    assert.deepEqual([final.totalCosto, final.totalBase, final.totalVenta], [24, 36, 60]);
    assert.deepEqual(final.recargas, antes);
});

test('C14 · una corrección inválida no produce efectos parciales', async t => {
    const db = await entregadas(t);
    const antes = db.leer();
    const [A, B] = antes.recargas.map(r => r._id);
    const valida = { recarga_id: A, helado_id: H1, cantidad: 9 };
    const invalidas = [
        ...[-1, 0.5, '1', null, Number.MAX_SAFE_INTEGER].map(cantidad => ({ recarga_id: B, helado_id: H1, cantidad })),
        { recarga_id: B, helado_id: H2, cantidad: 1 },
        { recarga_id: N, helado_id: H1, cantidad: 1 },
        valida, null,
    ];
    const cuerpos = [
        ...invalidas.map(mala => ({ correcciones: [valida, mala] })),
        { correcciones: {} },
        { recargas: [] },
        { catalogoNuevosDatos: [{ helado_id: H1, cantidad_inicial: 10, recargas: [1] }] },
        { catalogoNuevosDatos: [linea(H1, 10)] },
    ];
    for (const cuerpo of cuerpos) {
        const res = await db.solicitar('PUT', activa, { claveOperacion: 'mala', revision: 2, ...cuerpo });
        assert.equal(res.codigo, 400, JSON.stringify(cuerpo));
        assert.deepEqual(db.leer(), antes);
    }
});

test('C14 · el GET activo entrega el historial solo a detalle y edición', async t => {
    const db = await entregadas(t);
    for (const [consulta, visible] of [['', false], ['?vista=otra', false], ['?vista=detalle', true], ['?vista=edicion', true]]) {
        const { datos } = await db.solicitar('GET', activa + consulta);
        assert.equal('recargas' in datos, visible, consulta);
        if (visible) assert.deepEqual(datos.recargas, db.leer().recargas);
        assert.equal(datos.catalogo.some(i => 'recargas' in i), false);
    }
    assert.equal('recargas' in (await db.solicitar('GET', '/activas')).datos[0], false);
    // Las respuestas de escritura tampoco lo exponen, aun con operaciones guardadas.
    const otra = await db.solicitar('PUT', recarga, { ...entregaB, claveOperacion: 'c', revision: 2 });
    assert.equal(otra.codigo, 200);
    assert.equal(Object.hasOwn(otra.datos.nota, 'recargas'), false);
    assert.equal(db.leer().recargas.length, 3);
    const baja = await db.solicitar('DELETE', '/' + N, { revision: 3 });
    assert.equal(baja.codigo, 200);
    assert.equal(Object.hasOwn(baja.datos.notaEliminada, 'recargas'), false);
});

for (const rol of ['administrador', 'usuario', 'supervisor']) {
    test('C14 · historial de una finalizada según el rol ' + rol, async t => {
        const db = await historia(t, { rol });
        const detalle = await db.detalle('detalle');
        if (rol === 'supervisor') assert.equal(detalle.codigo, 403);
        else assert.deepEqual(detalle.datos.recargas, liquidacion().recargas);
        const vistas = rol === 'usuario' ? ['factura'] : rol === 'supervisor' ? ['detalle-supervisor'] : ['factura', 'detalle-supervisor'];
        for (const vista of vistas) {
            const res = await db.detalle(vista);
            assert.equal(res.codigo, 200);
            assert.doesNotMatch(JSON.stringify(res.datos), /recargas|totalRecargado/);
            // D14: el supervisor tampoco recibe cantidades iniciales ni entregadas.
            if (vista === 'detalle-supervisor') {
                assert.doesNotMatch(JSON.stringify(res.datos), /inicial|cantidadOriginal|cantidadTotal/i);
            }
        }
    });
}
