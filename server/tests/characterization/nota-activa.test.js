import assert from 'node:assert/strict';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';
import { beforeEach, test } from 'node:test';
import mongoose from 'mongoose';

const ids = {
    nota: '000000000000000000000001',
    vendedor: '000000000000000000000002',
    producto: '000000000000000000000003',
    renglon: '000000000000000000000004',
    ausente: '000000000000000000000005',
    recarga: '000000000000000000000006',
};

let Nota, Helado, Vendedor, router, pedir;

beforeEach(async t => {
    aislarPersistencia(t);
    pedir = await comoRol(t, 'usuario');

    ({ default: Vendedor } = await import('../../src/modules/vendedores/vendedor.models.js'));
    ({ default: Helado } = await import('../../src/modules/productos/helado.models.js'));
    ({ default: Nota } = await import('../../src/modules/notas/nota.models.js'));
    ({ default: router } = await import('../../src/modules/notas/nota.routes.js'));
});

function notaActiva() {
    const { ObjectId } = mongoose.Types;
    return {
        _id: new ObjectId(ids.nota),
        vendedor_id: new ObjectId(ids.vendedor),
        estado: 'activo', tipo: 'helados', turno: 'dia',
        playa: 'Evento',
        clima: 'nublado',
        catalogo: [{
            _id: new ObjectId(ids.renglon),
            helado_id: new ObjectId(ids.producto),
            cantidad_inicial: 7,
        }],
        recargas: [{
            _id: new ObjectId(ids.recarga), fecha: new Date('2026-01-15T12:00:00.000Z'),
            productos: [{ helado_id: new ObjectId(ids.producto), cantidad: 3 }],
        }],
    };
}

function lecturaDeNota(t) {
    const nota = notaActiva();
    return t.mock.method(Nota.collection, 'findOne', async filtro =>
        nota._id.equals(filtro._id) ? nota : null);
}

function lecturaDeReferencia(t, modelo, id, campos) {
    const documento = { _id: new mongoose.Types.ObjectId(id), ...campos };
    const lectura = t.mock.method(modelo.collection, 'find', (filtro, opciones) => {
        assert.deepEqual(filtro._id.$in.map(String), [id]);
        const proyeccion = Object.fromEntries(Object.keys(campos).map(campo => [campo, 1]));
        assert.deepEqual(opciones.projection, proyeccion);
        return { toArray: async () => [documento] };
    });
    return lectura;
}

function consultar(id) {
    return pedir(router, 'GET', '/activas/' + id);
}

test('T01 · el detalle activo devuelve vendedor, producto y cantidad total para la pantalla', async t => {
    const lectura = lecturaDeNota(t);
    const vendedores = lecturaDeReferencia(t, Vendedor, ids.vendedor, { nombre: 'Ada', apellido: 'Prueba' });
    const productos = lecturaDeReferencia(t, Helado, ids.producto, { nombre: 'Producto de prueba', imagen: '/fixture.png' });

    const { codigo, datos } = await consultar(ids.nota);
    assert.equal(codigo, 200);
    assert.equal(datos._id, ids.nota);
    assert.equal(datos.estado, 'activo');
    assert.equal(datos.playa, 'Evento');
    assert.equal(datos.clima, 'nublado');
    assert.deepEqual(datos.vendedor_id, { _id: ids.vendedor, nombre: 'Ada', apellido: 'Prueba' });
    assert.equal(datos.catalogo.length, 1);
    const [item] = datos.catalogo;
    assert.deepEqual(item.helado_id, { _id: ids.producto, nombre: 'Producto de prueba', imagen: '/fixture.png' });
    assert.equal(item.cantidad_inicial, 7);
    assert.equal(item.totalRecargado, 3);
    assert.equal('recargas' in item || 'recargas' in datos, false);
    assert.equal(item.cantidadTotal, 10);
    assert.equal(lectura.mock.callCount(), 1);
    assert.equal(vendedores.mock.callCount(), 1);
    assert.equal(productos.mock.callCount(), 1);
});

test('T01 · un identificador válido ausente devuelve 404 sin consultar referencias', async t => {
    const lectura = lecturaDeNota(t);
    const { codigo, datos } = await consultar(ids.ausente);
    assert.equal(codigo, 404);
    assert.deepEqual(datos, { error: 'Nota activa no encontrada' });
    assert.equal(lectura.mock.callCount(), 1);
    assert.equal(String(lectura.mock.calls[0].arguments[0]._id), ids.ausente);
});

test('T02 · identidad, colecciones y serialización de los modelos de esta versión', async () => {
    const vendedor = new Vendedor({
        _id: ids.vendedor, nombre: 'Ada', apellido: 'Prueba', edad: 30, ci: 'CI-PRUEBA',
    });
    const producto = new Helado({
        _id: ids.producto, nombre: 'Producto de prueba', imagen: '/fixture.png', estado: true,
        costo: 2, precioBase: 3, precioVenta: 5,
        tipo: 'helados',
    });
    const nota = new Nota({
        ...notaActiva(), totalCosto: 16, totalBase: 24, totalVenta: 40,
    });
    for (const documento of [vendedor, producto, nota]) await documento.validate();

    const refProducto = Nota.schema.path('catalogo.helado_id').options.ref;
    const refVendedor = Nota.schema.path('vendedor_id').options.ref;
    assert.equal(refProducto, 'Helado');
    assert.equal(refVendedor, 'Vendedor');
    assert.equal(Nota.db.model(refProducto), Helado);
    assert.equal(Nota.db.model(refVendedor), Vendedor);
    assert.equal(Nota.collection.name, 'notas');
    assert.equal(Helado.collection.name, 'helados');
    assert.equal(Vendedor.collection.name, 'vendedors');

    const datos = JSON.parse(JSON.stringify(nota));
    assert.equal(datos._id, ids.nota);
    assert.equal(datos.catalogo[0]._id, ids.renglon);
    assert.equal(datos.catalogo[0].helado_id, ids.producto);
    assert.equal(datos.vendedor_id, ids.vendedor);
    assert.equal(JSON.parse(JSON.stringify(producto))._id, datos.catalogo[0].helado_id);
    assert.equal(JSON.parse(JSON.stringify(vendedor))._id, datos.vendedor_id);
    assert.equal(datos.totalCosto, 16);
    assert.equal(datos.totalBase, 24);
    assert.equal(datos.totalVenta, 40);
});
