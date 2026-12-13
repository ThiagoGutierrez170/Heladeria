import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apertura, H1, H2, linea, N, nota, preparar, V } from './persistencia-notas.js';

function esperado(helado_id, cantidad_inicial, recargas = [], cantidad_vendida = 0, precio = 0, subtotal = 0) {
    return { helado_id, cantidad_inicial, recargas, cantidad_vendida, precio, subtotal };
}

function verificarNota(doc, id, estado, renglones, totales) {
    assert.equal(doc._id, id);
    assert.equal(doc.vendedor_id, V);
    assert.equal(doc.estado, estado);
    assert.equal(doc.playa, 'Evento');
    assert.equal(doc.clima, 'nublado');
    const ids = doc.catalogo.map(r => r._id);
    for (const renglon of ids) assert.match(renglon, /^[a-f0-9]{24}$/);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(doc.catalogo.map(({ _id, ...campos }) => campos), renglones);
    assert.deepEqual([doc.totalCosto, doc.totalBase, doc.totalVenta], totales);
}

async function abrir(db) {
    const { codigo, datos } = await db.pedir('POST', '/', apertura());
    assert.equal(codigo, 201);
    assert.match(datos._id, /^[a-f0-9]{24}$/);
    const guardada = db.leer(datos._id);
    assert.deepEqual(guardada, datos);
    verificarNota(guardada, datos._id, 'activo', [esperado(H1, 8)], [0, 0, 0]);
    return datos._id;
}

async function cambiar(db, ruta, body, id, renglones) {
    const { codigo, datos } = await db.pedir('PUT', ruta, body);
    assert.equal(codigo, 200);
    assert.ok(datos.mensaje);
    const guardada = db.leer(id);
    assert.deepEqual(datos.nota, guardada);
    verificarNota(guardada, id, 'activo', renglones, [0, 0, 0]);
}

async function cerrar(db, id, devoluciones, renglones, totales) {
    const idsAntes = db.leer(id).catalogo.map(r => r._id);
    const { codigo, datos } = await db.pedir('PUT', '/activas/' + id + '/finalizar', { devoluciones });
    assert.equal(codigo, 200);
    assert.ok(datos.message);
    const guardada = db.leer(id);
    verificarNota(guardada, id, 'finalizado', renglones, totales);
    assert.deepEqual(guardada.catalogo.map(r => r._id), idsAntes);
}

test('T10 · abrir con 8 y listar únicamente las activas con su vendedor', async t => {
    const db = await preparar(t, { notas: [nota([linea(H2, 2)], { estado: 'finalizado' })] });
    const finalizada = db.leer();
    const id = await abrir(db);
    const activa = db.leer(id);
    const { codigo, datos } = await db.pedir('GET', '/activas');
    assert.equal(codigo, 200);
    assert.deepEqual(datos, [{ ...activa, vendedor_id: { _id: V, nombre: 'Ada', apellido: 'Prueba' } }]);
    assert.deepEqual(db.leer(id), activa);
    assert.deepEqual(db.leer(), finalizada);
});

test('T11 · editar la cantidad inicial de 8 a 7', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 8)])] });
    await cambiar(db, '/activas/' + N, { catalogoNuevosDatos: [linea(H1, 7)] }, N, [esperado(H1, 7)]);
});

test('T11 · retirar el renglón de 2 + 1 y conservar las recargas del otro', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7, [3]), linea(H2, 2, [1])])] });
    await cambiar(db, '/activas/' + N, { catalogoNuevosDatos: [linea(H1, 7, [3])] },
        N, [esperado(H1, 7, [3])]);
});

test('T12 · recargar 3 al producto ya entregado', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7)])] });
    const renglon = db.leer().catalogo[0]._id;
    await cambiar(db, '/recargar/' + N, { recargas: { [H1]: 3 } }, N, [esperado(H1, 7, [3])]);
    assert.equal(db.leer().catalogo[0]._id, renglon);
});

test('T12 · incorporar un producto nuevo como primera entrega de 2', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7, [3])])] });
    const renglon = db.leer().catalogo[0]._id;
    await cambiar(db, '/recargar/' + N, { recargas: { [H2]: 2 } },
        N, [esperado(H1, 7, [3]), esperado(H2, 2)]);
    assert.equal(db.leer().catalogo[0]._id, renglon);
});

test('T13 · devolver 2 de las 10 entregadas y liquidar 8', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7, [3])])] });
    await cerrar(db, N, { [H1]: 2 }, [esperado(H1, 7, [3], 8, 3, 24)], [16, 24, 40]);
});

test('T13 · devolver 11 en un único renglón de 10 conserva la nota activa', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7, [3])])] });
    const antes = db.leer();
    const { codigo, datos } = await db.pedir('PUT', '/activas/' + N + '/finalizar', { devoluciones: { [H1]: 11 } });
    assert.equal(codigo, 400);
    assert.ok(datos.error);
    assert.deepEqual(db.leer(), antes);
    verificarNota(db.leer(), N, 'activo', [esperado(H1, 7, [3])], [0, 0, 0]);
});

test('T22 · devolución total y nula en la misma liquidación', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 4), linea(H2, 3)])] });
    await cerrar(db, N, { [H1]: 4, [H2]: 0 },
        [esperado(H1, 4, [], 0, 3, 0), esperado(H2, 3, [], 3, 6, 18)], [12, 18, 27]);
});

for (const rol of ['usuario', 'administrador']) {
    test('T10–T13 · ciclo integrado desde la apertura hasta los tres importes persistidos · ' + rol, async t => {
        const db = await preparar(t, { rol });
        const id = await abrir(db);
        await cambiar(db, '/activas/' + id, { catalogoNuevosDatos: [linea(H1, 7)] }, id, [esperado(H1, 7)]);
        assert.equal((await db.pedir('GET', '/activas')).codigo, 200);
        const renglon = db.leer(id).catalogo[0]._id;
        await cambiar(db, '/recargar/' + id, { recargas: { [H1]: 3 } }, id, [esperado(H1, 7, [3])]);
        const recargada = db.leer(id);
        assert.equal(recargada.catalogo[0]._id, renglon);
        const { codigo, datos } = await db.pedir('GET', '/activas/' + id);
        assert.equal(codigo, 200);
        assert.equal(datos._id, id);
        assert.equal(datos.catalogo.length, 1);
        assert.equal(datos.catalogo[0].helado_id._id, H1);
        assert.equal(datos.catalogo[0].cantidadTotal, 10);
        assert.deepEqual(db.leer(id), recargada);
        await cerrar(db, id, { [H1]: 2 }, [esperado(H1, 7, [3], 8, 3, 24)], [16, 24, 40]);
        const correccion = await db.pedir('PUT', '/finalizadas/' + id, { heladoId: H1, cantidadVendida: 5 });
        assert.equal(correccion.codigo, 200);
        assert.equal(db.leer(id).totalVenta, 25);
        assert.equal((await db.pedir('DELETE', '/' + id)).codigo, 200);
        assert.equal(db.leer(id), null);
    });
}
