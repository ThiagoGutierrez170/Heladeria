// B06 · contrato completo de GET /api/nota/activas/:id, fijado antes de extraer la operación.
// El diagnóstico de cada caso permite comparar la salida literal entre dos revisiones.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';
import { H1, H2, linea, N, nota, V } from './persistencia-notas.js';

const vendedor = { _id: V, nombre: 'Ada', apellido: 'Prueba' };
const producto = { _id: H1, nombre: 'Producto A', imagen: '/a.png' };
const fechas = { createdAt: '2026-01-15T09:00:00.000Z', updatedAt: '2026-01-15T11:00:00.000Z' };
const guardada = () => nota([linea(H1, 7, [3]), linea(H2, 0, [2])], {
    estado: 'activo', __v: 4, totalCosto: 0, totalBase: 0, totalVenta: 0, ...fechas,
    creador: '000000000000000000000077', claveAlta: 'privada',
    recibos: [{ actor: 'a', clave: 'c', clase: 'crear', huella: 'h', revision: 0 }],
});

async function preparar(t, { rol = 'usuario', falla, vendedores = [vendedor] } = {}) {
    aislarPersistencia(t);
    const pedir = await comoRol(t, rol);
    const { default: Nota } = await import('../../src/modules/notas/nota.models.js');
    const { default: Helado } = await import('../../src/modules/productos/helado.models.js');
    const { default: Vendedor } = await import('../../src/modules/vendedores/vendedor.models.js');
    const { default: router } = await import('../../src/modules/notas/nota.routes.js');
    const consultas = [];
    const documento = guardada();
    t.mock.method(Nota.collection, 'findOne', async (filtro, opciones) => {
        consultas.push('nota');
        if (falla === 'nota') throw new Error('fallo interno sintético');
        assert.deepEqual(opciones.projection, { recibos: 0, claveAlta: 0 });
        assert.equal(filtro.estado, 'activo');
        return String(filtro._id) === N ? structuredClone(documento) : null;
    });
    for (const [Modelo, filas, nombre] of [[Vendedor, vendedores, 'vendedor'], [Helado, [producto], 'producto']]) {
        t.mock.method(Modelo.collection, 'find', (filtro, opciones) => {
            consultas.push(nombre);
            assert.deepEqual(opciones.projection, nombre === 'vendedor'
                ? { nombre: 1, apellido: 1 } : { nombre: 1, imagen: 1 });
            return { toArray: async () => {
                if (falla === nombre) throw new Error('fallo interno sintético');
                return structuredClone(filas);
            } };
        });
    }
    return {
        consultas,
        async get(ruta) {
            const respuesta = await pedir(router, 'GET', ruta);
            t.diagnostic(ruta + ' ' + JSON.stringify(respuesta));
            return respuesta;
        },
    };
}

const acumulados = [
    { helado_id: producto, cantidad_inicial: 7, totalRecargado: 3, cantidadTotal: 10 },
    // Referencia sin producto maestro.
    { helado_id: { _id: H2, nombre: 'Producto no disponible' }, cantidad_inicial: 0, totalRecargado: 2, cantidadTotal: 2 },
];
const cabecera = {
    _id: N, vendedor_id: vendedor, tipo: 'helados', turno: 'dia', playa: 'Evento', clima: 'nublado',
    estado: 'activo', creador: '000000000000000000000077', __v: 4, revision: 4,
    totalCosto: 0, totalBase: 0, totalVenta: 0, ...fechas,
};

for (const rol of ['usuario', 'administrador']) {
    test('B06 · respuesta completa sin historial ni datos privados · ' + rol, async t => {
        const db = await preparar(t, { rol });
        for (const consulta of ['', '?vista=otra']) {
            const { codigo, datos } = await db.get('/activas/' + N + consulta);
            assert.equal(codigo, 200);
            assert.deepEqual(datos, { ...cabecera, catalogo: acumulados });
        }
    });
}

test('B06 · las vistas de detalle y edición agregan el historial y nada más', async t => {
    const db = await preparar(t);
    for (const vista of ['detalle', 'edicion']) {
        const { codigo, datos } = await db.get('/activas/' + N + '?vista=' + vista);
        assert.equal(codigo, 200);
        assert.deepEqual(datos, { ...cabecera, catalogo: acumulados, recargas: guardada().recargas });
    }
});

test('B06 · un vendedor sin documento se entrega como nulo', async t => {
    const db = await preparar(t, { vendedores: [] });
    const { codigo, datos } = await db.get('/activas/' + N);
    assert.equal(codigo, 200);
    assert.equal(datos.vendedor_id, null);
});

test('B06 · nota ausente: 404 sin consultar referencias', async t => {
    const db = await preparar(t);
    const respuesta = await db.get('/activas/000000000000000000000099');
    assert.deepEqual(respuesta, { codigo: 404, datos: { error: 'Nota activa no encontrada' } });
    assert.deepEqual(db.consultas, ['nota']);
});

const errorInterno = { codigo: 500,
    datos: { error: 'Error al obtener la nota activa', detalle: 'No se pudo completar la operación.' } };

// Defecto heredado: un ID mal formado responde 500 en lugar de 400. Se conserva en esta extracción.
test('B06 · ID mal formado: 500 sin consultar la base', async t => {
    const db = await preparar(t);
    assert.deepEqual(await db.get('/activas/no-es-un-id'), errorInterno);
    assert.deepEqual(db.consultas, []);
});

for (const falla of ['nota', 'vendedor', 'producto']) {
    test('B06 · fallo al leer ' + falla + ': 500 sin detalle interno', async t => {
        const db = await preparar(t, { falla });
        assert.deepEqual(await db.get('/activas/' + N), errorInterno);
    });
}

test('B06 · el supervisor recibe 403 sin tocar la base', async t => {
    const db = await preparar(t, { rol: 'supervisor' });
    const { codigo, datos } = await db.get('/activas/' + N);
    assert.equal(codigo, 403);
    assert.deepEqual(Object.keys(datos), ['error']);
    assert.deepEqual(db.consultas, []);
});
