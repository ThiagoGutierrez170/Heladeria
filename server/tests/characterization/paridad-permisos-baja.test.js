// Contrato 3.2, incremento 4: paridad del ciclo, límites, intención ajena y baja.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apertura, H1, linea, N, nota, preparar } from './persistencia-notas.js';

async function ciclo(t, devueltas) {
    const db = await preparar(t, { rol: 'administrador' });
    const alta = await db.pedir('POST', '/', apertura());
    assert.equal(alta.codigo, 201);
    const id = alta.datos._id;
    for (const [ruta, cuerpo] of [
        ['/activas/' + id, { catalogoNuevosDatos: [linea(H1, 7)] }],
        ['/recargar/' + id, { recargas: { [H1]: 3 } }],
        ['/activas/' + id + '/finalizar', { devoluciones: { [H1]: devueltas } }],
    ]) assert.equal((await db.pedir('PUT', ruta, cuerpo)).codigo, 200, ruta);
    return { db, id };
}

for (const [devueltas, vendidas, totales] of [[2, 8, [16, 24, 40]], [0, 10, [20, 30, 50]], [10, 0, [0, 0, 0]]]) {
    test('Ciclo 8 → 7 → +3 → devolver ' + devueltas + ' coincide en nota, factura y supervisor', async t => {
        const { db, id } = await ciclo(t, devueltas);
        const final = db.leer(id);
        assert.equal(final.catalogo[0].cantidad_vendida, vendidas);
        assert.deepEqual([final.totalCosto, final.totalBase, final.totalVenta], totales);

        const factura = await db.solicitar('GET', '/finalizadas/' + id + '/factura');
        assert.equal(factura.codigo, 200);
        assert.equal(factura.datos.gananciaTotalBase, totales[1]);
        const [fila] = factura.datos.detallesFactura;
        assert.deepEqual([fila.cantidadTotal, fila.cantidadVendida, fila.gananciaBase], [10, vendidas, totales[1]]);

        const supervisor = await db.solicitar('GET', '/finalizadas/' + id + '/detalle-supervisor');
        assert.equal(supervisor.codigo, 200);
        assert.equal(supervisor.datos.totalGeneralVenta, totales[2]);
        assert.equal(supervisor.datos.detallesVenta[0].cantidadVendida, vendidas);
    });
}

test('La baja de una finalizada exige la revisión vigente y elimina también sus recargas', async t => {
    const { db, id } = await ciclo(t, 2);
    const antes = db.leer(id);
    assert.equal(antes.recargas.length, 1);
    assert.equal((await db.solicitar('DELETE', '/' + id, { revision: antes.__v - 1 })).codigo, 409);
    assert.deepEqual(db.leer(id), antes);
    assert.equal((await db.solicitar('DELETE', '/' + id, { revision: antes.__v })).codigo, 200);
    assert.equal(db.leer(id), null);
    assert.deepEqual(db.todas(), []);
});

test('La confirmación de una intención de otro titular no se revela', async t => {
    const ajeno = { actor: '000000000000000000000099', clave: 'ajena', clase: 'recargar', huella: 'x', revision: 1 };
    const db = await preparar(t, { notas: [nota([linea(H1, 8)], { recibos: [ajeno] })] });
    const res = await db.solicitar('GET', '/operaciones/ajena?notaId=' + N);
    assert.equal(res.codigo, 404);
    assert.deepEqual(Object.keys(res.datos), ['error']);
});
