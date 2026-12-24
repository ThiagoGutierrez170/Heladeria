import { test } from 'node:test';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';
import { historia, liquidacion, producto } from './lecturas-historial.js';
import { apertura, H1, N, preparar } from './persistencia-notas.js';

// Cada lectura emite las filas y sus totales tal como salen del controlador.
// Los defectos observados no forman parte de las expectativas de regresión.
for (const caso of ['referencia', 'precios cambiados', 'cero legítimo', 'campos ausentes', 'producto ausente']) {
    test('R05 · ' + caso + ' en ambos listados, detalles y factura', async t => {
        const n = liquidacion();
        let maestro = { ...producto };
        if (caso === 'precios cambiados') Object.assign(maestro, { costo: 4, precioBase: 6, precioVenta: 9 });
        if (caso === 'cero legítimo') {
            // Costo y base pactados al cierre eran cero. Venta sí tenía valor.
            Object.assign(n.catalogo[0], { costo: 0, precioBase: 0, subtotal: 0 });
            n.totalCosto = 0;
            n.totalBase = 0;
        }
        if (caso === 'campos ausentes') {
            for (const k of ['costo', 'precioBase', 'precioVenta']) delete n.catalogo[0][k];
            delete n.catalogo[0].subtotal;
            for (const k of ['totalCosto', 'totalBase', 'totalVenta']) delete n[k];
        }
        if (caso === 'producto ausente') maestro = null;
        const db = await historia(t, { notas: [n], maestro });
        for (const ruta of ['/finalizadas', '/finalizadas/supervisor', ...['detalle', 'detalle-supervisor', 'factura']
            .map(sufijo => '/finalizadas/' + N + '/' + sufijo)]) {
            t.diagnostic(JSON.stringify({ caso, ruta, ...await db.get(ruta) }));
        }
    });
}

test('R09 · extremos del día y creación anterior al cierre', async t => {
    // Testigos alrededor de medianoche UTC y de los límites locales de Asunción.
    const instantes = [
        '2026-01-14T23:59:59.999Z', '2026-01-15T00:00:00.000Z',
        '2026-01-15T02:59:59.999Z', '2026-01-15T03:00:00.000Z',
        '2026-01-16T02:59:59.999Z', '2026-01-16T03:00:00.000Z',
    ];
    const notas = instantes.map((createdAt, i) => liquidacion({
        _id: (100 + i).toString(16).padStart(24, '0'), createdAt,
    }));
    const db = await historia(t, { notas });
    for (const consulta of ['startDate=2026-01-15', 'endDate=2026-01-15',
        'startDate=2026-01-15&endDate=2026-01-15', 'startDate=2026-01-17']) {
        for (const ruta of ['/finalizadas', '/finalizadas/supervisor']) {
            const desde = db.consultas.length;
            const respuesta = await db.get(ruta + '?' + consulta);
            t.diagnostic(JSON.stringify({ zona: Intl.DateTimeFormat().resolvedOptions().timeZone, ruta, consulta,
                codigo: respuesta.codigo, filas: respuesta.datos.notas?.map(n => n.createdAt),
                predicados: db.consultas.slice(desde).filter(c => ['lista', 'conteo'].includes(c.op)) }));
        }
    }
});

for (const estado of ['activo', 'finalizado']) {
    test('R09 · lecturas por ID de nota en estado ' + estado, async t => {
        const db = await historia(t, { notas: [liquidacion({ estado })] });
        for (const ruta of ['/activas/' + N, ...['detalle', 'detalle-supervisor', 'factura']
            .map(sufijo => '/finalizadas/' + N + '/' + sufijo)]) {
            const desde = db.consultas.length;
            const respuesta = await db.get(ruta);
            t.diagnostic(JSON.stringify({ estado, ruta, codigo: respuesta.codigo,
                predicado: db.consultas.slice(desde).find(c => c.op === 'nota')?.filtro }));
        }
    });
}

test('R10 · validación del modelo y respuesta de alta de vendedor', async t => {
    aislarPersistencia(t);
    const pedir = await comoRol(t, 'usuario');
    const { default: Vendedor } = await import('../../src/modules/vendedores/vendedor.models.js');
    const { default: router } = await import('../../src/modules/vendedores/vendedor.routes.js');
    const insercion = t.mock.method(Vendedor.collection, 'insertOne', async doc => ({ acknowledged: true, insertedId: doc._id }));
    const base = { nombre: 'Ada', apellido: 'Prueba', edad: 30, ci: 'V-01', estado: true };
    for (const body of [base, { ...base, estado: false, contacto: 'Contacto de prueba' }]) {
        const error = new Vendedor(body).validateSync();
        t.diagnostic(JSON.stringify({ estado: body.estado, contactoPresente: !!body.contacto,
            modeloValido: !error, ...await pedir(router, 'POST', '/', body), inserciones: insercion.mock.callCount() }));
    }
});

test('R10 · claves del error de apertura disponibles para CrearNota', async t => {
    const db = await preparar(t);
    for (const body of [
        { ...apertura(), catalogo: [{ helado_id: '000000000000000000000099', cantidad_inicial: 1 }] },
        { ...apertura(), playa: 'Playa de prueba', catalogo: [{ helado_id: H1, cantidad_inicial: 0 }] },
    ]) {
        const { codigo, datos } = await db.pedir('POST', '/', body);
        t.diagnostic(JSON.stringify({ codigo, claves: Object.keys(datos), notasGuardadas: db.todas().length }));
    }
});
