import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apertura, H1, H2, linea, N, nota, preparar } from './persistencia-notas.js';

const activa = '/activas/' + N;
const recarga = '/recargar/' + N;
const cierre = activa + '/finalizar';
const prepararActiva = t => preparar(t, { notas: [nota([linea(H1, 8), linea(H2, 2)])] });
const entrega = { claveOperacion: 'entrega', revision: 0, recargas: { [H1]: 3 } };
const devolver = { claveOperacion: 'cierre', revision: 0, devoluciones: { [H1]: 2, [H2]: 2 } };

test('Alta simultánea y reintento tras baja física', async t => {
    const db = await preparar(t);
    const cuerpo = { ...apertura(), claveOperacion: 'alta' };
    let segunda;
    db.ganchos.insertar = async () => {
        delete db.ganchos.insertar;
        segunda = await db.solicitar('POST', '/', cuerpo);
    };
    const primera = await db.solicitar('POST', '/', cuerpo);
    assert.equal(segunda.codigo, 201);
    assert.equal(primera.codigo, 200);
    const resultado = segunda.datos.confirmacion;
    assert.deepEqual(primera.datos, { confirmacion: resultado });
    assert.equal(db.todas().length, 1);
    assert.deepEqual((await db.solicitar('GET', '/operaciones/alta')).datos, primera.datos);
    assert.equal((await db.solicitar('POST', '/', { ...cuerpo, turno: 'noche' })).codigo, 409);
    const baja = '/' + resultado.notaId;
    assert.equal((await db.solicitar('DELETE', baja, { revision: 1 })).codigo, 409);
    assert.equal((await db.solicitar('DELETE', baja, { revision: 0 })).codigo, 200);
    assert.equal((await db.solicitar('DELETE', baja, { revision: 0 })).codigo, 404);
    assert.equal((await db.solicitar('GET', '/operaciones/alta')).codigo, 404);
    assert.equal((await db.solicitar('PUT', '/recargar' + baja, entrega)).codigo, 404);
    assert.equal(db.todas().length, 0);
});

test('Dos recargas simultáneas con la misma clave confirman una vez, otra intención suma de nuevo', async t => {
    const db = await prepararActiva(t);
    let ganadora;
    db.ganchos.Nota = async () => {
        delete db.ganchos.Nota;
        ganadora = await db.solicitar('PUT', recarga, entrega);
    };
    const repetida = await db.solicitar('PUT', recarga, entrega);
    assert.equal(ganadora.codigo, 200);
    assert.deepEqual(repetida.datos, { confirmacion: ganadora.datos.confirmacion });
    assert.deepEqual(db.leer().catalogo[0].recargas, [3]);
    assert.equal((await db.solicitar('PUT', recarga, { ...entrega, revision: 1 })).codigo, 409);
    assert.equal((await db.solicitar('PUT', activa, entrega)).codigo, 409);
    const nueva = { ...entrega, claveOperacion: 'otra', revision: 1 };
    assert.equal((await db.solicitar('PUT', recarga, nueva)).codigo, 200);
    assert.deepEqual(db.leer().catalogo[0].recargas, [3, 3]);
    const editar = { claveOperacion: 'editar', revision: 2, turno: 'noche' };
    const editada = await db.solicitar('PUT', activa, editar);
    const cerrar = { ...devolver, revision: 3 };
    const cerrada = await db.solicitar('PUT', cierre, cerrar);
    assert.equal(cerrada.codigo, 200);
    const antes = db.leer();
    for (const [ruta, cuerpo, resultado] of [[recarga, entrega, ganadora], [activa, editar, editada], [cierre, cerrar, cerrada]]) {
        assert.deepEqual((await db.solicitar('PUT', ruta, cuerpo)).datos, { confirmacion: resultado.datos.confirmacion });
    }
    assert.deepEqual((await db.solicitar('GET', '/operaciones/entrega?notaId=' + N)).datos, repetida.datos);
    assert.deepEqual(db.leer(), antes);
});

for (const ganaCierre of [false, true]) {
    test('Cruce recarga/cierre sobre revisión cero, gana ' + (ganaCierre ? 'cierre' : 'recarga'), async t => {
        const db = await prepararActiva(t);
        const primera = ganaCierre ? [recarga, entrega] : [cierre, devolver];
        const segunda = ganaCierre ? [cierre, devolver] : [recarga, entrega];
        db.ganchos.Nota = async () => {
            delete db.ganchos.Nota;
            assert.equal((await db.solicitar('PUT', ...segunda)).codigo, 200);
        };
        assert.equal((await db.solicitar('PUT', ...primera)).codigo, 409);
        const final = db.leer();
        assert.equal(final.__v, 1);
        assert.equal(final.estado, ganaCierre ? 'finalizado' : 'activo');
        assert.deepEqual(final.catalogo[0].recargas, ganaCierre ? [] : [3]);
        assert.equal(final.totalBase, ganaCierre ? 18 : 0);
    });
}

test('Fallo parcial al leer segundo precio o confirmar nota permite repetir sin efectos previos', async t => {
    const db = await prepararActiva(t);
    const antes = db.leer();
    for (const punto of ['leerHelado', 'Nota']) {
        db.ganchos[punto] = id => { if (punto === 'Nota' || id === H2) throw Error('fallo sintético'); };
        assert.equal((await db.solicitar('PUT', cierre, devolver)).codigo, 500);
        assert.deepEqual(db.leer(), antes);
        assert.equal((await db.solicitar('GET', '/operaciones/cierre?notaId=' + N)).codigo, 404);
        delete db.ganchos[punto];
    }
    assert.equal((await db.solicitar('PUT', cierre, devolver)).codigo, 200);
    assert.equal(db.leer().__v, 1);
});

test('Cantidades, sumas, devolución inclusiva y corrección sobre todas las entregas', async t => {
    const db = await prepararActiva(t);
    const inicial = db.leer();
    for (const invalida of [-1, 0.5, 3, null, '0', false]) {
        assert.equal((await db.solicitar('PUT', cierre, { ...devolver, devoluciones: { [H1]: 0, [H2]: invalida } })).codigo, 400);
        assert.deepEqual(db.leer(), inicial);
    }
    assert.equal((await db.solicitar('PUT', recarga, { recargas: { [H1]: 1 } })).codigo, 400);
    assert.equal((await db.solicitar('PUT', cierre, { ...devolver, devoluciones: { otro: 0 } })).codigo, 400);
    assert.equal((await db.solicitar('PUT', recarga, { ...entrega, recargas: { [H1]: Number.MAX_SAFE_INTEGER } })).codigo, 400);
    assert.deepEqual(db.leer(), inicial);
    assert.equal((await db.solicitar('PUT', recarga, entrega)).codigo, 200);
    assert.equal((await db.solicitar('PUT', cierre, { ...devolver, revision: 1, devoluciones: { [H1]: 11, [H2]: 0 } })).codigo, 200);
    assert.deepEqual(db.leer().catalogo.map(i => [i.cantidad_vendida, i.cantidad_devuelta]), [[0, 11], [2, 0]]);
    const corregir = { claveOperacion: 'corregir', revision: 2, heladoId: H1, cantidadVendida: 11 };
    const ruta = '/finalizadas/' + N;
    assert.equal((await db.solicitar('PUT', ruta, { ...corregir, cantidadVendida: 12 })).codigo, 400);
    const corregida = await db.solicitar('PUT', ruta, corregir);
    assert.equal(corregida.codigo, 200);
    assert.deepEqual((await db.solicitar('PUT', ruta, corregir)).datos, { confirmacion: corregida.datos.confirmacion });
    const final = db.leer();
    assert.deepEqual([final.totalCosto, final.totalBase, final.totalVenta], [30, 45, 73]);
    assert.equal(final.catalogo[0].cantidad_devuelta, 0);
});
