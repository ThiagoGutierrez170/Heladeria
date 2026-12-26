import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';
import { altaYEdicion } from '../support/maestro-en-memoria.js';

let Helado, Vendedor, Nota, productos, vendedores, notas;

beforeEach(async t => {
    aislarPersistencia(t);
    ({ default: Helado } = await import('../../src/modules/productos/helado.models.js'));
    ({ default: Vendedor } = await import('../../src/modules/vendedores/vendedor.models.js'));
    ({ default: Nota } = await import('../../src/modules/notas/nota.models.js'));
    ({ default: productos } = await import('../../src/modules/productos/helado.routes.js'));
    ({ default: vendedores } = await import('../../src/modules/vendedores/vendedor.routes.js'));
    ({ default: notas } = await import('../../src/modules/notas/nota.routes.js'));
});

const idPrincipal = '000000000000000000000061';
const idSegundo = '000000000000000000000062';
const idTercero = '000000000000000000000063';

function verificarProducto(producto, nombre, imagen) {
    assert.equal(producto._id, idPrincipal);
    assert.equal(producto.nombre, nombre);
    assert.equal(producto.imagen, imagen);
    assert.equal(producto.costo, 2);
    assert.equal(producto.precioBase, 3);
    assert.equal(producto.precioVenta, 5);
}

for (const rol of ['administrador', 'usuario']) {
    test('T06 · alta, lista activa por precio, detalle y edición parcial de producto · ' + rol, async t => {
        const pedir = await comoRol(t, rol);
        const almacen = altaYEdicion(t, Helado);
        const producto = {
            _id: idPrincipal, nombre: 'Producto A', imagen: '/a.png',
            costo: 2, precioBase: 3, precioVenta: 5, estado: true,
            tipo: 'helados',
        };
        const alta = await pedir(productos, 'POST', '/', producto);
        assert.equal(alta.codigo, 201);
        verificarProducto(alta.datos, producto.nombre, producto.imagen);

        const filas = [
            almacen.porId(idPrincipal),
            { _id: idSegundo, nombre: 'Producto B', precioVenta: 4, estado: true },
            { _id: idTercero, nombre: 'Producto C', precioVenta: 3, estado: false },
        ];
        t.mock.method(Helado.collection, 'find', (filtro, opciones) => {
            assert.deepEqual(filtro, { estado: true });
            assert.deepEqual(opciones.sort, { precioVenta: 1 });
            return { toArray: async () => filas.filter(p => p.estado).sort((a, b) => a.precioVenta - b.precioVenta) };
        });
        const lista = await pedir(productos, 'GET', '/');
        assert.equal(lista.codigo, 200);
        assert.deepEqual(lista.datos.map(p => p._id), [idSegundo, idPrincipal]);

        t.mock.method(Helado.collection, 'findOne', async filtro => almacen.porId(filtro._id));
        const detalle = await pedir(productos, 'GET', '/' + idPrincipal);
        assert.equal(detalle.codigo, 200);
        verificarProducto(detalle.datos, producto.nombre, producto.imagen);
        const cambios = { nombre: 'Producto editado', imagen: '/editado.png' };
        const edicion = await pedir(productos, 'PUT', '/' + idPrincipal, cambios);
        assert.equal(edicion.codigo, 200);
        verificarProducto(edicion.datos, cambios.nombre, cambios.imagen);
        await assert.rejects(pedir(productos, 'PUT', '/recargar/' + idPrincipal, {}), /Ruta de prueba no encontrada/);
        assert.equal((await pedir(productos, 'PUT', '/' + idPrincipal, { tipo: 'golosinas' })).codigo, 409);
        assert.equal((await pedir(productos, 'PUT', '/' + idPrincipal, { stock: 3 })).codigo, 400);
        assert.equal(almacen.porId(idPrincipal).tipo, 'helados');
        assert.equal('stock' in alta.datos || 'cantidadCaja' in alta.datos, false);
        const relectura = await pedir(productos, 'GET', '/' + idPrincipal);
        verificarProducto(relectura.datos, cambios.nombre, cambios.imagen);
    });

    test('T08 · alta, lista por estado, detalle y edición de vendedor mediante checkbox · ' + rol, async t => {
        const pedir = await comoRol(t, rol);
        const almacen = altaYEdicion(t, Vendedor);
        const vendedor = {
            _id: idPrincipal, nombre: 'Ada', apellido: 'Prueba',
            ci: 'CI-PRUEBA-A', estado: true, edad: 30, contacto: 'Dato retirado',
        };
        const alta = await pedir(vendedores, 'POST', '/', vendedor);
        assert.equal(alta.codigo, 201);
        assert.equal(alta.datos._id, idPrincipal);
        for (const retirado of ['edad', 'contacto', 'anioNacimiento']) assert.equal(retirado in alta.datos, false);
        const inactivo = { ...vendedor, _id: idSegundo, ci: 'CI-PRUEBA-B', estado: false };
        t.mock.method(Vendedor.collection, 'find', (filtro, opciones) => {
            assert.deepEqual(filtro, {});
            assert.deepEqual(opciones.sort, { estado: -1 });
            return { toArray: async () => [almacen.porId(idPrincipal), inactivo] };
        });
        const lista = await pedir(vendedores, 'GET', '/');
        assert.equal(lista.codigo, 200);
        assert.deepEqual(lista.datos.map(v => [v._id, v.estado]), [[idPrincipal, true], [idSegundo, false]]);

        t.mock.method(Vendedor.collection, 'findOne', async filtro => almacen.porId(filtro._id));
        const detalle = await pedir(vendedores, 'GET', '/' + idPrincipal);
        assert.equal(detalle.codigo, 200);
        assert.equal(detalle.datos.nombre, vendedor.nombre);
        assert.equal(detalle.datos._id, idPrincipal);
        const edicion = await pedir(vendedores, 'PUT', '/' + idPrincipal, { ...vendedor, estado: 'off' });
        assert.equal(edicion.codigo, 200);
        assert.equal(edicion.datos._id, idPrincipal);
        assert.equal(edicion.datos.estado, false);
        assert.equal(almacen.porId(idPrincipal).estado, false);

        const conAnio = await pedir(vendedores, 'PUT', '/' + idPrincipal, { ...vendedor, anioNacimiento: '1990' });
        assert.equal(conAnio.codigo, 200);
        assert.deepEqual([conAnio.datos.anioNacimiento, conAnio.datos.estado], [1990, true]);
        const sinAnio = await pedir(vendedores, 'PUT', '/' + idPrincipal, { ...vendedor, anioNacimiento: '' });
        assert.equal(sinAnio.datos.anioNacimiento, null);
    });

    for (const [maestro, referencia] of [['producto', 'catalogo.helado_id'], ['vendedor', 'vendedor_id']]) {
        if (rol === 'usuario' && maestro === 'producto') continue;
        test('T09 · baja de ' + maestro + ' con y sin referencia en nota · ' + rol, async t => {
            const pedir = await comoRol(t, rol);
            const [Modelo, router] = maestro === 'producto' ? [Helado, productos] : [Vendedor, vendedores];
            const conReferencia = { _id: new mongoose.Types.ObjectId(idPrincipal), nombre: 'Vinculado' };
            const sinReferencia = { _id: new mongoose.Types.ObjectId(idSegundo), nombre: 'Libre' };
            const registros = new Map([[idPrincipal, conReferencia], [idSegundo, sinReferencia]]);
            const consultas = [];
            t.mock.method(Nota.collection, 'findOne', async filtro => {
                assert.deepEqual(Object.keys(filtro), [referencia]);
                const id = String(filtro[referencia]);
                consultas.push(id);
                return id === idPrincipal ? { _id: new mongoose.Types.ObjectId(idTercero) } : null;
            });
            const borrado = t.mock.method(Modelo.collection, 'findOneAndDelete', async filtro => {
                const id = String(filtro._id);
                const registro = registros.get(id);
                registros.delete(id);
                return registro ?? null;
            });
            const rechazo = await pedir(router, 'DELETE', '/' + idPrincipal);
            assert.equal(rechazo.codigo, 400);
            assert.equal(typeof rechazo.datos.error, 'string');
            assert.equal(borrado.mock.callCount(), 0);
            assert.equal(registros.get(idPrincipal), conReferencia);

            const baja = await pedir(router, 'DELETE', '/' + idSegundo);
            assert.equal(baja.codigo, 200);
            assert.equal(typeof baja.datos.mensaje, 'string');
            assert.equal(borrado.mock.callCount(), 1);
            assert.deepEqual(consultas, [idPrincipal, idSegundo]);
            assert.deepEqual([...registros.keys()], [idPrincipal]);
        });
    }
}

test('T18 · producto con ID inválido, ID ausente y fallo interno de lectura', async t => {
    const pedir = await comoRol(t, 'administrador');
    const consultas = [];
    t.mock.method(Helado.collection, 'findOne', async filtro => {
        const id = String(filtro._id);
        consultas.push(id);
        if (id === idPrincipal) throw new Error('Lectura sintética interrumpida');
        return null;
    });
    for (const [id, codigo] of [['invalido', 400], [idSegundo, 404], [idPrincipal, 500]]) {
        const respuesta = await pedir(productos, 'GET', '/' + id);
        assert.equal(respuesta.codigo, codigo);
        assert.equal(typeof respuesta.datos.error, 'string');
    }
    assert.deepEqual(consultas, [idSegundo, idPrincipal]);
});

test('T18 · una nota activa existente carece de factura de finalizada', async t => {
    const pedir = await comoRol(t, 'administrador');
    t.mock.method(Nota.collection, 'findOne', async filtro => {
        assert.equal(String(filtro._id), idPrincipal);
        return {
            _id: filtro._id, vendedor_id: new mongoose.Types.ObjectId(idSegundo),
            estado: 'activo', playa: 'Evento', catalogo: [],
        };
    });
    t.mock.method(Vendedor.collection, 'find', () => ({
        toArray: async () => [{ _id: new mongoose.Types.ObjectId(idSegundo), nombre: 'Ada', apellido: 'Prueba' }],
    }));
    const respuesta = await pedir(notas, 'GET', '/finalizadas/' + idPrincipal + '/factura');
    assert.equal(respuesta.codigo, 404);
    assert.equal(typeof respuesta.datos.error, 'string');
});

test('C10 · el catálogo acepta Golosinas y filtra activos por tipo', async t => {
    const pedir = await comoRol(t, 'usuario');
    const almacen = altaYEdicion(t, Helado);
    const producto = { _id: idPrincipal, nombre: 'Caramelo', costo: 2, precioBase: 3, precioVenta: 5, estado: true };
    for (const tipo of [undefined, null, 'otro']) {
        assert.equal((await pedir(productos, 'POST', '/', { ...producto, tipo })).codigo, 400);
    }
    const alta = await pedir(productos, 'POST', '/', { ...producto, tipo: 'golosinas' });
    assert.equal(alta.codigo, 201);
    assert.equal(alta.datos.tipo, 'golosinas');
    t.mock.method(Helado.collection, 'find', filtro => {
        assert.deepEqual(filtro, { estado: true, tipo: 'golosinas' });
        return { toArray: async () => [almacen.porId(idPrincipal)] };
    });
    const lista = await pedir(productos, 'GET', '/?tipo=golosinas');
    assert.equal(lista.codigo, 200);
    assert.deepEqual(lista.datos.map(p => p.tipo), ['golosinas']);
    assert.equal((await pedir(productos, 'GET', '/?tipo=otro')).codigo, 400);
});
