// B05 · precios del maestro mientras la nota está activa y precios fijos al finalizar.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';
import { altaYEdicion } from '../support/maestro-en-memoria.js';
import { apertura, G1, H1, H2, linea, N, nota, preparar } from './persistencia-notas.js';

const ID = '000000000000000000000061';
const base = { _id: ID, nombre: 'Producto A', tipo: 'helados', estado: true, costo: 2, precioBase: 3, precioVenta: 5 };
const invalidos = [
    ['negativo', { costo: -1 }], ['ausente', { precioBase: undefined }], ['nulo', { precioVenta: null }],
    ['vacío', { costo: '' }], ['en blanco', { costo: '  ' }], ['texto numérico', { precioBase: '3' }],
    ['booleano', { costo: false }], ['decimal', { costo: 2.5 }], ['decimal mínimo', { precioVenta: 5.0001 }],
    ['entero inseguro', { precioVenta: Number.MAX_SAFE_INTEGER + 1 }], ['lista', { costo: [] }], ['no numérico', { costo: NaN }],
    ['infinito', { precioVenta: Infinity }], ['fuera de rango', { precioVenta: Number.MAX_SAFE_INTEGER * 2 }],
    ['costo sobre base', { costo: 4 }], ['base sobre venta', { precioBase: 6 }],
];
const validos = [[2, 3, 5], [0, 0, 0], [0, 0, 4], [3, 3, 3],
    [Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER - 1]];
const precios = ([costo, precioBase, precioVenta]) => ({ costo, precioBase, precioVenta });

async function catalogo(t) {
    aislarPersistencia(t);
    const pedir = await comoRol(t, 'usuario');
    const { default: Helado } = await import('../../src/modules/productos/helado.models.js');
    const { default: router } = await import('../../src/modules/productos/helado.routes.js');
    return { Helado, pedir: (metodo, ruta, body) => pedir(router, metodo, ruta, body) };
}

for (const tipo of ['helados', 'golosinas']) {
    for (const terna of validos) {
        test('B05 · alta y edición válidas ' + terna.join('/') + ' · ' + tipo, async t => {
            const { Helado, pedir } = await catalogo(t);
            const almacen = altaYEdicion(t, Helado);
            const alta = await pedir('POST', '/', { ...base, tipo, ...precios(terna) });
            assert.equal(alta.codigo, 201);
            const edicion = await pedir('PUT', '/' + ID, precios(terna.map(p => p + 1)));
            assert.equal(edicion.codigo, 200);
            const { costo, precioBase, precioVenta } = almacen.porId(ID);
            assert.deepEqual([costo, precioBase, precioVenta], terna.map(p => p + 1));
        });
    }
}

test('B05 · precios inválidos se rechazan en alta y edición sin escribir', async t => {
    const { Helado, pedir } = await catalogo(t);
    const almacen = altaYEdicion(t, Helado);
    for (const [caso, cambio] of invalidos) {
        const respuesta = await pedir('POST', '/', { ...base, ...cambio });
        assert.equal(respuesta.codigo, 400, 'alta ' + caso);
        assert.match(respuesta.datos.error, /precio|costo/i);
        assert.equal(almacen.porId(ID), null);
    }
    assert.equal((await pedir('POST', '/', base)).codigo, 201);
    const antes = almacen.porId(ID);
    for (const [caso, cambio] of invalidos) {
        const cuerpo = { ...precios([2, 3, 5]), ...cambio };
        assert.equal((await pedir('PUT', '/' + ID, cuerpo)).codigo, 400, 'edición ' + caso);
    }
    // Un precio suelto podría romper el orden al cruzarse con otra edición: van los tres.
    for (const campo of ['costo', 'precioBase', 'precioVenta']) {
        assert.equal((await pedir('PUT', '/' + ID, { [campo]: 3 })).codigo, 400, campo);
    }
    assert.deepEqual(almacen.porId(ID), antes);
    assert.equal((await pedir('PUT', '/' + ID, { nombre: 'Otro' })).codigo, 200);
});

const nueva = (campos = {}) => nota([linea(H1, 8)], campos);
const cerrar = (db, devoluciones = {}, id = N) => db.pedir('PUT', '/activas/' + id + '/finalizar', { devoluciones });
const corregir = (db, cantidadVendida, id = N, heladoId = H1) =>
    db.pedir('PUT', '/finalizadas/' + id, { heladoId, cantidadVendida });
const terna = item => [item.costo, item.precioBase, item.precioVenta];
const totales = doc => [doc.totalCosto, doc.totalBase, doc.totalVenta];
const sinPrecios = doc => doc.catalogo.every(i => terna(i).every(p => p === undefined));

test('B05 · las activas no fijan precios: todas cierran con los vigentes, con recargas y reincorporaciones', async t => {
    const otra = '000000000000000000000011';
    const db = await preparar(t, { rol: 'administrador', notas: [nueva(), nueva({ _id: otra })] });
    const recargar = (id, productos) => db.pedir('PUT', '/recargar/' + id, { recargas: productos });

    assert.equal((await recargar(N, { [H1]: 2 })).codigo, 200);
    db.maestro(H1, precios([10, 20, 30]));
    // Recarga posterior al cambio, que además incorpora un producto.
    assert.equal((await recargar(N, { [H1]: 1, [H2]: 2 })).codigo, 200);
    // Retiro y reincorporación en la segunda nota.
    const editar = lineas => db.pedir('PUT', '/activas/' + otra, { catalogoNuevosDatos: lineas });
    assert.equal((await editar([linea(H2, 1)])).codigo, 200);
    assert.equal((await editar([linea(H2, 1), linea(H1, 4)])).codigo, 200);
    assert.ok(sinPrecios(db.leer(N)) && sinPrecios(db.leer(otra)));
    db.maestro(H1, precios([1, 7, 9]));

    assert.equal((await cerrar(db, { [H1]: 1 })).codigo, 200);
    assert.equal((await cerrar(db, {}, otra)).codigo, 200);
    const [a, b] = [db.leer(N), db.leer(otra)];
    assert.deepEqual(a.catalogo.map(terna), [[1, 7, 9], [4, 6, 9]]);
    assert.deepEqual(a.catalogo.map(i => i.subtotal), [70, 12]);
    assert.deepEqual(totales(a), [18, 82, 108]);
    assert.deepEqual(b.catalogo.map(terna), [[4, 6, 9], [1, 7, 9]]);
    assert.deepEqual(totales(b), [8, 34, 45]);
});

test('el cierre registra la fecha de finalización y la corrección la conserva', async t => {
    const db = await preparar(t, { rol: 'administrador', notas: [nueva()] });
    assert.equal('fechaFinalizacion' in db.leer(), false);
    const antes = Date.now();
    const falsa = '2020-01-01T00:00:00.000Z';
    assert.equal((await db.pedir('PUT', '/activas/' + N + '/finalizar', { devoluciones: {}, fechaFinalizacion: falsa })).codigo, 200);
    const cierre = db.leer().fechaFinalizacion;
    assert.ok(Date.parse(cierre) >= antes && Date.parse(cierre) <= Date.now());
    assert.equal((await corregir(db, 3)).codigo, 200);
    assert.equal(db.leer().fechaFinalizacion, cierre);
});

test('B05 · tras el cierre, correcciones y consultas ignoran el maestro', async t => {
    const db = await preparar(t, { rol: 'administrador', notas: [nota([linea(H1, 8), linea(H2, 3)])] });
    assert.equal((await cerrar(db, { [H1]: 2 })).codigo, 200);
    const cerrada = db.leer();
    const lecturas = async () => {
        const salidas = [];
        for (const vista of ['detalle', 'detalle-supervisor', 'factura']) {
            const { codigo, datos } = await db.solicitar('GET', '/finalizadas/' + N + '/' + vista);
            assert.equal(codigo, 200);
            salidas.push(datos);
        }
        return salidas;
    };
    const antes = await lecturas();
    db.maestro(H1, precios([100, 200, 300]));
    db.maestro(H2, precios([0, 0, 0]));
    assert.deepEqual(await lecturas(), antes);
    assert.deepEqual(db.leer(), cerrada);

    assert.equal((await corregir(db, 4)).codigo, 200);
    const corregida = db.leer();
    assert.deepEqual(corregida.catalogo.map(terna), cerrada.catalogo.map(terna));
    assert.deepEqual(corregida.recargas, cerrada.recargas);
    assert.deepEqual([corregida.catalogo[0].cantidad_devuelta, corregida.catalogo[0].subtotal], [4, 12]);
    assert.deepEqual(totales(corregida), [20, 30, 47]);

    const [detalle, supervisor, factura] = await lecturas();
    assert.deepEqual([detalle.gananciaMinima, detalle.gananciaBase, detalle.gananciaTotal], [20, 30, 47]);
    assert.deepEqual(detalle.detallesGanancias.map(f => [f.precioUnitario, f.subtotal, f.gananciaMinima, f.gananciaTotal]),
        [[3, 12, 8, 20], [6, 18, 12, 27]]);
    assert.deepEqual(supervisor.detallesVenta.map(f => f.subtotalVenta), [20, 27]);
    assert.equal(supervisor.totalGeneralVenta, 47);
    for (const fila of supervisor.detallesVenta) {
        assert.deepEqual(Object.keys(fila).sort(), ['cantidadVendida', 'nombre', 'subtotalVenta']);
    }
    assert.deepEqual(factura.detallesFactura.map(f => f.gananciaBase), [12, 18]);
    assert.equal(factura.gananciaTotalBase, 30);
});

test('B05 · los precios históricos en cero se respetan', async t => {
    const db = await preparar(t, { rol: 'administrador', notas: [nueva()] });
    db.maestro(H1, precios([0, 0, 0]));
    assert.equal((await cerrar(db, { [H1]: 2 })).codigo, 200);
    db.maestro(H1, precios([2, 3, 5]));
    assert.equal((await corregir(db, 8)).codigo, 200);
    assert.deepEqual(db.leer().catalogo.map(terna), [[0, 0, 0]]);
    assert.deepEqual(totales(db.leer()), [0, 0, 0]);
    const { datos } = await db.solicitar('GET', '/finalizadas/' + N + '/factura');
    assert.deepEqual([datos.detallesFactura[0].gananciaBase, datos.gananciaTotalBase], [0, 0]);
    const detalle = await db.solicitar('GET', '/finalizadas/' + N + '/detalle');
    assert.equal(detalle.datos.detallesGanancias[0].precioUnitario, 0);
});

test('B05 · precios e importes enviados por el cliente no tienen efecto', async t => {
    const falso = { nombre: 'Falso', precio: 999, ...precios([999, 999, 999]), subtotal: 999 };
    const cabecera = { totalCosto: 999, totalBase: 999, totalVenta: 999 };
    const db = await preparar(t);
    const alta = await db.pedir('POST', '/', { ...apertura(), ...cabecera, catalogo: [{ ...linea(H1, 8), ...falso }] });
    assert.equal(alta.codigo, 201);
    const id = alta.datos._id;
    for (const [ruta, cuerpo] of [
        ['/activas/' + id, { catalogoNuevosDatos: [{ ...linea(H1, 8), ...falso }] }],
        ['/recargar/' + id, { recargas: { [H1]: 2 } }],
        ['/activas/' + id + '/finalizar', { devoluciones: {}, catalogo: [{ helado_id: H1, ...falso }] }],
        ['/finalizadas/' + id, { heladoId: H1, cantidadVendida: 4, ...falso }],
    ]) assert.equal((await db.pedir('PUT', ruta, { ...cuerpo, ...cabecera })).codigo, 200, ruta);
    const final = db.leer(id);
    assert.deepEqual(final.catalogo.map(i => [i.nombre, ...terna(i), i.subtotal]), [['Producto A', 2, 3, 5, 12]]);
    assert.deepEqual(totales(final), [8, 12, 20]);
});

test('B05 · reintentos tras cambiar el catálogo devuelven la confirmación sin recalcular', async t => {
    const db = await preparar(t, { notas: [nueva()] });
    const cierre = { claveOperacion: 'cierre', revision: 0, devoluciones: {} };
    const primera = await db.solicitar('PUT', '/activas/' + N + '/finalizar', cierre);
    db.maestro(H1, precios([10, 20, 30]));
    const correccion = { claveOperacion: 'corregir', revision: 1, heladoId: H1, cantidadVendida: 2 };
    const segunda = await db.solicitar('PUT', '/finalizadas/' + N, correccion);
    const guardada = db.leer();
    for (const [ruta, cuerpo, original] of [
        ['/activas/' + N + '/finalizar', cierre, primera], ['/finalizadas/' + N, correccion, segunda],
    ]) {
        const repetida = await db.solicitar('PUT', ruta, cuerpo);
        assert.equal(repetida.codigo, 200);
        assert.deepEqual(repetida.datos, { confirmacion: original.datos.confirmacion });
    }
    assert.deepEqual(db.leer(), guardada);
    assert.deepEqual(totales(guardada), [4, 6, 10]);
});

test('B05 · precios inválidos en el maestro o importes fuera de rango impiden cerrar sin efectos', async t => {
    const db = await preparar(t, { notas: [nota([linea(H1, 2), linea(H2, 2)])] });
    const antes = db.leer();
    for (const cambio of [{ costo: 7 }, { precioVenta: null }, { costo: -1 }, { costo: 2.5 }, { nombre: '' },
        { precioVenta: Number.MAX_SAFE_INTEGER }]) {
        db.maestro(H2, { nombre: 'Producto B', ...precios([4, 6, 9]), ...cambio });
        assert.equal((await cerrar(db)).codigo, 400, JSON.stringify(cambio));
        assert.deepEqual(db.leer(), antes);
    }
    db.maestro(H2, { nombre: 'Producto B', ...precios([4, 6, 9]) });
    assert.equal((await cerrar(db)).codigo, 200);
});

test('B05 · un cambio de catálogo posterior a la lectura no altera el cierre en curso', async t => {
    const db = await preparar(t, { notas: [nueva()] });
    db.ganchos.Nota = async () => {
        delete db.ganchos.Nota;
        db.maestro(H1, precios([10, 20, 30]));
    };
    assert.equal((await cerrar(db)).codigo, 200);
    assert.deepEqual(db.leer().catalogo.map(terna), [[2, 3, 5]]);
    assert.deepEqual(totales(db.leer()), [16, 24, 40]);
});

test('B05 · una golosina finaliza y corrige con sus tres precios', async t => {
    const db = await preparar(t, { notas: [nota([linea(G1, 4)], { tipo: 'golosinas' })] });
    assert.equal((await cerrar(db)).codigo, 200);
    db.maestro(G1, precios([9, 9, 9]));
    assert.equal((await corregir(db, 1, N, G1)).codigo, 200);
    assert.deepEqual(totales(db.leer()), [2, 3, 5]);
});

const vistas = async db => {
    const salidas = [];
    for (const vista of ['detalle', 'detalle-supervisor', 'factura']) {
        const { codigo, datos } = await db.solicitar('GET', '/finalizadas/' + N + '/' + vista);
        assert.equal(codigo, 200, vista);
        salidas.push(datos);
    }
    return salidas;
};
const nombres = ([detalle, supervisor, factura]) =>
    [detalle.detallesGanancias, supervisor.detallesVenta, factura.detallesFactura].map(f => f.map(i => i.nombre));

test('B05 · la activa sigue el nombre vigente y la finalizada conserva nombre y precios', async t => {
    const db = await preparar(t, { rol: 'administrador', notas: [nota([linea(H1, 8), linea(H2, 3, [1])])] });
    const activa = async () => (await db.solicitar('GET', '/activas/' + N)).datos.catalogo.map(i => i.helado_id.nombre);
    db.maestro(H1, { nombre: 'Nombre vigente', ...precios([10, 20, 30]) });
    assert.deepEqual(await activa(), ['Nombre vigente', 'Producto B']);
    assert.equal((await cerrar(db)).codigo, 200);
    const cerrada = db.leer();
    const comercial = doc => doc.catalogo.map(i => [i.nombre, ...terna(i)]);
    assert.deepEqual(comercial(cerrada), [['Nombre vigente', 10, 20, 30], ['Producto B', 4, 6, 9]]);

    db.maestro(H1, { nombre: 'Renombrado', ...precios([1, 1, 1]) });
    assert.equal((await corregir(db, 5)).codigo, 200);
    assert.deepEqual(comercial(db.leer()), comercial(cerrada));
    assert.deepEqual(db.leer().recargas, cerrada.recargas);
    const esperados = ['Nombre vigente', 'Producto B'];
    assert.deepEqual(nombres(await vistas(db)), [esperados, esperados, esperados]);
});

test('B05 · sin producto maestro las vistas conservan todos los renglones y se puede corregir', async t => {
    const db = await preparar(t, { rol: 'administrador', notas: [nota([linea(H1, 8), linea(H2, 3, [1])])] });
    assert.equal((await cerrar(db)).codigo, 200);
    db.borrar(H2);
    const [detalle, supervisor, factura] = await vistas(db);
    const esperados = ['Producto A', 'Producto B'];
    assert.deepEqual(nombres([detalle, supervisor, factura]), [esperados, esperados, esperados]);
    assert.equal(detalle.detallesGanancias[1].helado_id, H2);
    assert.deepEqual(detalle.recargas[0].productos.map(p => p.helado_id), [H2]);
    assert.deepEqual(factura.detallesFactura.map(f => f.gananciaBase), [24, 24]);
    assert.equal(factura.gananciaTotalBase, 48);
    assert.deepEqual(supervisor.detallesVenta.map(f => f.subtotalVenta), [40, 36]);
    assert.equal((await corregir(db, 2, N, H2)).codigo, 200);
    assert.deepEqual(totales(db.leer()), [24, 36, 58]);
});

test('B05 · una activa sin producto maestro se lee y el cierre se rechaza sin efectos', async t => {
    const db = await preparar(t, { notas: [nueva()] });
    db.borrar(H1);
    const { codigo, datos } = await db.solicitar('GET', '/activas/' + N);
    assert.equal(codigo, 200);
    assert.deepEqual(datos.catalogo[0].helado_id, { _id: H1, nombre: 'Producto no disponible' });
    const antes = db.leer();
    assert.equal((await cerrar(db)).codigo, 404);
    assert.deepEqual(db.leer(), antes);
});
