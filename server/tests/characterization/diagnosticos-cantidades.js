import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apertura, cantidades, H1, H2, linea, N, nota, preparar } from './persistencia-notas.js';

// Ejecutar explícitamente con node --test. Cada medición relee las escrituras confirmadas.
// Los códigos y resultados observados quedan en TAP para revisión al cambiar el comportamiento.
function medir(t, db, paso, respuesta) {
    const notas = db.todas().map(n => ({
        id: n._id,
        version: n.__v,
        estado: n.estado,
        filas: n.catalogo.map(r => ({
            renglon: r._id, producto: r.helado_id, inicial: r.cantidad_inicial, recargas: cantidades(n, r.helado_id),
            vendida: r.cantidad_vendida, precios: [r.costo, r.precioBase, r.precioVenta], subtotal: r.subtotal,
        })),
        totales: [n.totalCosto, n.totalBase, n.totalVenta],
    }));
    t.diagnostic(JSON.stringify({ paso, codigo: respuesta?.codigo, error: respuesta?.datos?.detalle ?? respuesta?.datos?.error,
        notas }));
}

const recargar = (db, cantidad = 3) => db.pedir('PUT', '/recargar/' + N, { recargas: { [H1]: cantidad } });
const editar = db => db.pedir('PUT', '/activas/' + N, { catalogoNuevosDatos: [linea(H1, 7)] });
const cerrar = (db, devoluciones) => db.pedir('PUT', '/activas/' + N + '/finalizar', { devoluciones });

for (const punto of ['segundo producto', 'guardar nota']) {
    test('R02 · fallo al ' + punto + ' y reintento del cierre', async t => {
        const db = await preparar(t, { notas: [nota([linea(H1, 4), linea(H2, 3)])] });
        const modelo = punto === 'segundo producto' ? 'leerHelado' : 'Nota';
        let inyectado = false;
        db.ganchos[modelo] = id => {
            if (modelo === 'leerHelado' && id !== H2) return;
            inyectado = true;
            throw new Error('Fallo sintético antes de confirmar ' + punto);
        };
        const devoluciones = { [H1]: 2, [H2]: 1 };
        medir(t, db, 'antes del cierre');
        medir(t, db, 'tras el fallo', await cerrar(db, devoluciones));
        assert.ok(inyectado, 'el fallo debe alcanzar el punto seleccionado');
        delete db.ganchos[modelo];
        medir(t, db, 'tras el reintento', await cerrar(db, devoluciones));
    });
}

for (const pareja of ['edición con recarga', 'recarga con cierre']) {
    test('R03 · ' + pareja + ' antes de confirmar la primera escritura de nota', async t => {
        const db = await preparar(t, { notas: [nota([linea(H1, 8)])] });
        const primeraEsEdicion = pareja === 'edición con recarga';
        let intercalada = false;
        db.ganchos.Nota = async () => {
            // La primera solicitud ya leyó la versión y modificó su copia privada.
            delete db.ganchos.Nota;
            medir(t, db, 'primera suspendida antes de updateOne');
            const segunda = primeraEsEdicion ? await recargar(db) : await cerrar(db, { [H1]: 2 });
            medir(t, db, 'segunda completada', segunda);
            intercalada = true;
        };
        medir(t, db, 'estado común');
        const primera = primeraEsEdicion ? await editar(db) : await recargar(db);
        assert.ok(intercalada, 'la segunda operación debe terminar dentro de la barrera');
        medir(t, db, 'primera reanudada', primera);
    });
}

const reintentos = [
    ['apertura', [], db => db.pedir('POST', '/', apertura())],
    ['edición', [nota([linea(H1, 8)])], editar],
    ['recarga', [nota([linea(H1, 7)])], recargar],
    ['cierre', [nota([linea(H1, 7, [3])])], db => cerrar(db, { [H1]: 2 })],
];
for (const [operacion, notas, enviar] of reintentos) {
    test('R04 · respuesta perdida tras ' + operacion, async t => {
        const db = await preparar(t, { notas });
        medir(t, db, 'antes del envío');
        // El observador ve la confirmación. El reenvío carece de la respuesta y de su ID.
        const revision = db.leer()?.__v ?? 0;
        const mismoEnvio = { pedir: (metodo, ruta, cuerpo) => db.solicitar(metodo, ruta,
            { ...cuerpo, revision, claveOperacion: 'ensayo-' + operacion.normalize('NFD').replace(/[\u0300-\u036f]/g, '') }) };
        const respuestaServidor = await enviar(mismoEnvio);
        assert.ok([200, 201].includes(respuestaServidor.codigo), 'el primer envío debe completarse');
        medir(t, db, 'confirmado por el servidor, respuesta descartada', respuestaServidor);
        const repetida = await enviar(mismoEnvio);
        assert.deepEqual(repetida.datos.confirmacion, respuestaServidor.datos.confirmacion);
        medir(t, db, 'reintento de la misma intención', repetida);
        if (operacion === 'recarga') {
            medir(t, db, 'otra entrega intencional de 3', await recargar(db));
        }
    });
}

for (const devolucion of [-1, 0.5, 11]) {
    test('R06 · devolución de ' + devolucion + ' sobre 10 entregadas', async t => {
        const db = await preparar(t, { notas: [nota([linea(H1, 7, [3])])] });
        medir(t, db, 'antes de devolver');
        medir(t, db, 'devolución de ' + devolucion, await cerrar(db, { [H1]: devolucion }));
    });
}

test('R06 · corrección con recargas y precios vigentes distintos, seguida de anulación', async t => {
    const historica = nota([{ ...linea(H1, 7, [3]), cantidad_vendida: 7, nombre: 'Producto A', costo: 2, precioBase: 3, precioVenta: 5, subtotal: 21 }],
        { estado: 'finalizado', totalCosto: 14, totalBase: 21, totalVenta: 35 });
    const db = await preparar(t, { notas: [historica], preciosH1: { costo: 4, precioBase: 6, precioVenta: 9 } });
    medir(t, db, 'liquidación histórica');
    for (const cantidadVendida of [8, 6]) {
        const respuesta = await db.pedir('PUT', '/finalizadas/' + N, { heladoId: H1, cantidadVendida });
        medir(t, db, 'corrección a ' + cantidadVendida, respuesta);
    }
    medir(t, db, 'anulación', await db.pedir('DELETE', '/' + N));
});
