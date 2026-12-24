import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apertura, cantidades, G1, H1, H2, linea, N, nota, preparar, V } from './persistencia-notas.js';

// Precios vigentes del maestro sintético. Un renglón activo no guarda ninguno.
const A = { nombre: 'Producto A', costo: 2, precioBase: 3, precioVenta: 5 };
const B = { nombre: 'Producto B', costo: 4, precioBase: 6, precioVenta: 9 };

function esperado(helado_id, cantidad_inicial, recargas = [], cantidad_vendida = 0, precios = {}, subtotal = 0) {
    return { helado_id, cantidad_inicial, recargas, cantidad_vendida, ...precios, subtotal };
}

function verificarNota(doc, id, estado, renglones, totales) {
    assert.equal(doc._id, id);
    assert.equal(doc.vendedor_id, V);
    assert.equal(doc.estado, estado);
    assert.equal(doc.playa, 'Evento');
    const ids = doc.catalogo.map(r => r._id);
    for (const renglon of ids) assert.match(renglon, /^[a-f0-9]{24}$/);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(doc.catalogo.map(({ _id, cantidad_devuelta, ...campos }) =>
        ({ ...campos, recargas: cantidades(doc, campos.helado_id) })), renglones);
    assert.deepEqual([doc.totalCosto, doc.totalBase, doc.totalVenta], totales);
}

async function abrir(db) {
    const { codigo, datos } = await db.pedir('POST', '/', apertura());
    assert.equal(codigo, 201);
    assert.match(datos._id, /^[a-f0-9]{24}$/);
    const guardada = db.leer(datos._id);
    const { confirmacion, ...publica } = datos;
    assert.equal(confirmacion.revision, 0);
    assert.equal(Object.hasOwn(publica, 'recargas'), false);
    const { recargas, ...comercial } = guardada;
    assert.deepEqual(comercial, publica);
    assert.deepEqual(recargas, []);
    verificarNota(guardada, datos._id, 'activo', [esperado(H1, 8)], [0, 0, 0]);
    return datos._id;
}

async function cambiar(db, ruta, body, id, renglones) {
    const { codigo, datos } = await db.pedir('PUT', ruta, body);
    assert.equal(codigo, 200);
    assert.ok(datos.mensaje);
    const guardada = db.leer(id);
    assert.equal(Object.hasOwn(datos.nota, 'recargas'), false);
    const { recargas, ...publica } = guardada;
    assert.deepEqual(datos.nota, publica);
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
    const { recargas, ...publica } = activa;
    assert.deepEqual(datos, [{ ...publica, vendedor_id: { _id: V, nombre: 'Ada', apellido: 'Prueba' } }]);
    assert.deepEqual(db.leer(id), activa);
    assert.deepEqual(db.leer(), finalizada);
});

test('T11 · editar la cantidad inicial de 8 a 7', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 8)])] });
    await cambiar(db, '/activas/' + N, { catalogoNuevosDatos: [linea(H1, 7)] }, N, [esperado(H1, 7)]);
});

test('T11 · retirar un renglón sin recargas y conservar el que las tiene', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7, [3]), linea(H2, 2)])] });
    const antes = db.leer();
    const sinEntregado = await db.pedir('PUT', '/activas/' + N, { catalogoNuevosDatos: [linea(H2, 2)] });
    assert.equal(sinEntregado.codigo, 400);
    assert.deepEqual(db.leer(), antes);
    await cambiar(db, '/activas/' + N, { catalogoNuevosDatos: [linea(H1, 7)] },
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
        N, [esperado(H1, 7, [3]), esperado(H2, 0, [2])]);
    assert.equal(db.leer().catalogo[0]._id, renglon);
});

test('T13 · devolver 2 de las 10 entregadas y liquidar 8', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 7, [3])])] });
    await cerrar(db, N, { [H1]: 2 }, [esperado(H1, 7, [3], 8, A, 24)], [16, 24, 40]);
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
        [esperado(H1, 4, [], 0, A, 0), esperado(H2, 3, [], 3, B, 18)], [12, 18, 27]);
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
        await cerrar(db, id, { [H1]: 2 }, [esperado(H1, 7, [3], 8, A, 24)], [16, 24, 40]);
        const correccion = await db.pedir('PUT', '/finalizadas/' + id, { heladoId: H1, cantidadVendida: 5 });
        assert.equal(correccion.codigo, 200);
        assert.equal(db.leer(id).totalVenta, 25);
        assert.equal((await db.pedir('DELETE', '/' + id)).codigo, 200);
        assert.equal(db.leer(id), null);
    });
}

test('C08/C10 · ambos tipos y turnos comparten vendedor y lista; el turno admite corrección', async t => {
    const db = await preparar(t);
    for (const [tipo, producto] of [['helados', H1], ['golosinas', G1]]) {
        for (const turno of ['dia', 'noche']) {
            const body = { ...apertura(), catalogo: [linea(producto, 8)] };
            if (tipo !== 'helados') body.tipo = tipo;
            if (turno !== 'dia') body.turno = turno;
            const alta = await db.pedir('POST', '/', body);
            assert.equal(alta.codigo, 201);
            const id = alta.datos._id;
            assert.deepEqual([db.leer(id).tipo, db.leer(id).turno], [tipo, turno]);
            const cambio = turno === 'dia' ? 'noche' : 'dia';
            assert.equal((await db.pedir('PUT', '/activas/' + id, { turno: cambio })).codigo, 200);
            assert.equal(db.leer(id).turno, cambio);
            assert.equal(db.leer(id).tipo, tipo);
            assert.equal((await db.pedir('PUT', '/recargar/' + id, { recargas: { [producto]: 2 } })).codigo, 200);
        }
    }
    const activas = await db.pedir('GET', '/activas');
    assert.deepEqual(activas.datos.map(n => n.tipo).sort(), ['golosinas', 'golosinas', 'helados', 'helados']);
    for (const n of activas.datos) {
        const producto = n.catalogo[0].helado_id;
        await cerrar(db, n._id, { [producto]: 2 }, [esperado(producto, 8, [2], 8, producto === G1 ? { ...A, nombre: 'Caramelo' } : A, 24)], [16, 24, 40]);
    }
});

test('C10 · entradas incompatibles se rechazan antes de guardar cualquier renglón', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 8)])] });
    for (const parche of [{ tipo: null }, { tipo: 'otro' }, { turno: 'tarde' }, { turno: null },
        { catalogo: [linea(H1, 1), linea(G1, 0)] }]) {
        assert.equal((await db.pedir('POST', '/', { ...apertura(), ...parche })).codigo, 400);
    }
    assert.equal(db.todas().length, 1);
    const inicial = db.leer();
    for (const [ruta, cuerpo, codigo] of [
        ['/activas/', { tipo: 'golosinas' }, 409],
        ['/activas/', { turno: 'tarde' }, 400],
        ['/activas/', { turno: 'noche', catalogoNuevosDatos: [linea(H1, 3), linea(G1, 1)] }, 400],
        ['/recargar/', { recargas: { [H1]: 1, [G1]: 2 } }, 400],
        ['/recargar/', { recargas: { [H1]: 1, [H2]: -1 } }, 400],
        ['/activas/', { turno: 'noche', catalogoNuevosDatos: [linea(H1, 3), linea(H2, 1.5)] }, 400],
    ]) {
        assert.equal((await db.pedir('PUT', ruta + N, cuerpo)).codigo, codigo);
        assert.deepEqual(db.leer(), inicial);
    }
});

test('C09 · el clima recibido no se guarda ni se devuelve en el ciclo de la nota', async t => {
    const db = await preparar(t);
    const { default: Nota } = await import('../../src/modules/notas/nota.models.js');
    assert.equal(Nota.schema.path('clima'), undefined);
    const sinClima = respuesta => assert.equal(JSON.stringify(respuesta).includes('clima'), false);
    const extra = { clima: 'lluvia' };
    const alta = await db.pedir('POST', '/', { ...apertura(), ...extra });
    assert.equal(alta.codigo, 201);
    const id = alta.datos._id;
    sinClima([alta.datos, db.leer(id)]);
    for (const [ruta, cuerpo] of [['/activas/' + id, extra], ['/activas/' + id + '/finalizar', { devoluciones: { [H1]: 2 } }]]) {
        const respuesta = await db.pedir('PUT', ruta, cuerpo);
        assert.equal(respuesta.codigo, 200);
        sinClima([respuesta.datos, db.leer(id)]);
    }
    const guardada = db.leer(id);
    assert.deepEqual([guardada.totalCosto, guardada.totalBase, guardada.totalVenta], [12, 18, 30]);
});
