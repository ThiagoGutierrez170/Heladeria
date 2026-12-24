import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fecha, historia, liquidacion, persona, producto } from './lecturas-historial.js';
import { H1, N, preparar, V } from './persistencia-notas.js';

for (const supervisor of [false, true]) {
    test('T14 · filtros, páginas y conteo del listado ' + (supervisor ? 'supervisor' : 'general'), async t => {
        const otra = (n, dia, campos) => liquidacion({
            _id: n.toString(16).padStart(24, '0'), createdAt: '2026-01-' + dia + 'T12:00:00.000Z', ...campos,
        });
        const anterior = otra(101, '13');
        const intermedia = otra(102, '14', { tipo: 'golosinas', turno: 'noche' });
        const db = await historia(t, { rol: supervisor ? 'supervisor' : 'usuario', notas: [
            anterior, otra(103, '14', { estado: 'activo' }), otra(104, '12'),
            liquidacion(), otra(105, '17'), otra(106, '14', { playa: 'San José' }), intermedia,
        ] });
        const ruta = supervisor ? '/finalizadas/supervisor' : '/finalizadas';
        const paginas = [[liquidacion(), intermedia], [anterior], []];
        for (const [i, filas] of paginas.entries()) {
            const desde = db.consultas.length;
            const { codigo, datos } = await db.get(ruta + '?playa=Evento&startDate=2026-01-13&endDate=2026-01-16&limit=2&page=' + (i + 1));
            assert.equal(codigo, 200);
            assert.deepEqual(datos, {
                notas: filas.map(n => ({
                    _id: n._id, vendedor_id: { _id: V, ...persona }, playa: 'Evento', createdAt: n.createdAt,
                    ...(supervisor ? { recaudacionTotal: 40 } : { clima: 'nublado', gananciaBaseTotal: 24 }),
                })),
                totalRecords: 3, totalPages: 2, currentPage: i + 1,
            });
            const consultas = db.consultas.slice(desde);
            const [lista] = consultas.filter(c => c.op === 'lista');
            const [conteo] = consultas.filter(c => c.op === 'conteo');
            assert.deepEqual(lista.filtro, conteo.filtro);
            assert.equal('tipo' in lista.filtro || 'tipo' in conteo.filtro, false);
            assert.equal(lista.filtro.estado, 'finalizado');
            assert.equal(lista.filtro.playa, 'Evento');
            assert.ok(lista.filtro.createdAt.$gte instanceof Date);
            assert.ok(lista.filtro.createdAt.$lte instanceof Date);
            assert.deepEqual(lista.opciones.sort, { createdAt: -1 });
            assert.equal(lista.opciones.skip, i * 2);
            assert.equal(lista.opciones.limit, 2);
            if (filas.length) comprobarReferencia(consultas, 'Vendedor', V, { nombre: 1, apellido: 1 });
        }
    });
}

function comprobarReferencia(consultas, op, id, projection) {
    const referencia = consultas.find(c => c.op === op);
    assert.deepEqual(referencia.ids, [id]);
    assert.deepEqual(referencia.projection, projection);
}

test('T15–T17 · tres vistas de la misma nota finalizada y factura tras cambiar el precio base', async t => {
    const maestro = { ...producto };
    const db = await historia(t, { maestro });
    const general = await db.detalle('detalle');
    assert.equal(general.codigo, 200);
    assert.deepEqual(general.datos, {
        revision: 0,
        detallesGanancias: [{ helado_id: H1, nombre: producto.nombre, imagen: producto.imagen,
            cantidadInicial: 7, totalRecargado: 3, cantidadOriginal: 10, cantidadVendida: 8, precioUnitario: 3, subtotal: 24, gananciaMinima: 16, gananciaBase: 24, gananciaTotal: 40 }],
        recargas: liquidacion().recargas,
        gananciaMinima: 16, gananciaBase: 24, gananciaTotal: 40,
        vendedor_id: persona, playa: 'Evento', clima: 'nublado', fecha,
    });
    comprobarReferencia(db.consultas, 'Helado', H1, undefined);
    comprobarReferencia(db.consultas, 'Vendedor', V, { nombre: 1, apellido: 1 });
    const desdeSupervisor = db.consultas.length;
    const supervisor = await db.detalle('detalle-supervisor');
    assert.equal(supervisor.codigo, 200);
    const { detallesVenta, ...cabecera } = supervisor.datos;
    assert.deepEqual(cabecera, { vendedor: { _id: V, ...persona }, playa: 'Evento', clima: 'nublado', fecha, totalGeneralVenta: 40 });
    assert.equal(detallesVenta.length, 1);
    const { subtotalVenta, ...fila } = detallesVenta[0];
    assert.equal(subtotalVenta, null);
    assert.deepEqual(fila, { nombre: producto.nombre, imagen: producto.imagen, cantidadVendida: 8 });
    comprobarReferencia(db.consultas.slice(desdeSupervisor), 'Helado', H1, { nombre: 1, imagen: 1 });
    comprobarReferencia(db.consultas.slice(desdeSupervisor), 'Vendedor', V, { nombre: 1, apellido: 1 });

    for (const precioBase of [3, 11]) {
        maestro.precioBase = precioBase;
        const desdeFactura = db.consultas.length;
        const factura = await db.detalle('factura');
        assert.equal(factura.codigo, 200);
        assert.deepEqual(factura.datos, {
            detallesFactura: [{ nombre: producto.nombre, imagen: producto.imagen,
                cantidadTotal: 10, cantidadVendida: 8, gananciaBase: 24 }],
            gananciaTotalBase: 24, vendedor: persona, playa: 'Evento', clima: 'nublado', createdAt: fecha,
        });
        comprobarReferencia(db.consultas.slice(desdeFactura), 'Helado', H1, { nombre: 1, precioBase: 1, imagen: 1 });
        comprobarReferencia(db.consultas.slice(desdeFactura), 'Vendedor', V, { nombre: 1, apellido: 1 });
    }
});

function corregible(estado) {
    const n = liquidacion({ estado, totalCosto: 12, totalBase: 18, totalVenta: 30 });
    // 5 iniciales más la recarga de 3 de la liquidación: 8 entregadas.
    Object.assign(n.catalogo[0], { cantidad_inicial: 5, cantidad_vendida: 6, subtotal: 18 });
    return n;
}

test('T23 · corregir a 5 vendidas, releer el renglón y sus tres importes', async t => {
    const n = corregible('finalizado');
    const db = await preparar(t, { notas: [n] });
    const respuesta = await db.pedir('PUT', '/finalizadas/' + N, { heladoId: H1, cantidadVendida: 5 });
    assert.equal(respuesta.codigo, 200);
    assert.ok(respuesta.datos.mensaje);
    const guardada = db.leer(N);
    assert.equal(Object.hasOwn(respuesta.datos.nota, 'recargas'), false);
    const { recargas, ...publica } = guardada;
    assert.deepEqual(respuesta.datos.nota, publica);
    assert.deepEqual(recargas, n.recargas);
    assert.equal(guardada._id, N);
    assert.equal(guardada.vendedor_id, V);
    assert.equal(guardada.estado, 'finalizado');
    assert.deepEqual(guardada.catalogo, [{ ...n.catalogo[0], cantidad_vendida: 5, cantidad_devuelta: 3, subtotal: 15 }]);
    assert.deepEqual([guardada.totalCosto, guardada.totalBase, guardada.totalVenta], [10, 15, 25]);
});

test('T23 · intentar corregir una activa conserva el documento', async t => {
    const db = await preparar(t, { notas: [liquidacion({ estado: 'activo', totalCosto: 0, totalBase: 0, totalVenta: 0,
        catalogo: [{ helado_id: H1, cantidad_inicial: 8, cantidad_vendida: 0 }], recargas: [] })] });
    const antes = db.leer(N);
    const respuesta = await db.pedir('PUT', '/finalizadas/' + N, { heladoId: H1, cantidadVendida: 5 });
    assert.equal(respuesta.codigo, 404);
    assert.ok(respuesta.datos.error);
    assert.deepEqual(db.leer(N), antes);
});
