import { aislarPersistencia, solicitar } from '../support/router-aislado.js';
import { H1, linea, N, nota, V } from './persistencia-notas.js';

export const fecha = '2026-01-15T12:00:00.000Z';
export const persona = { nombre: 'Ada', apellido: 'Prueba' };
export const producto = { _id: H1, nombre: 'Producto A', imagen: '/prueba.png', costo: 2, precioBase: 3, precioVenta: 5 };

export function liquidacion(campos = {}) {
    return nota([{ ...linea(H1, 7, [3]), cantidad_vendida: 8, precio: 3, subtotal: 24 }], {
        estado: 'finalizado', createdAt: fecha, updatedAt: '2026-01-17T15:00:00.000Z',
        totalCosto: 16, totalBase: 24, totalVenta: 40, ...campos,
    });
}

// Solo lecturas. Una escritura, aun si el controlador atrapa su error, falla en el arnés.
export async function historia(t, { notas = [liquidacion()], maestro = { ...producto } } = {}) {
    aislarPersistencia(t);
    const { default: Nota } = await import('../../src/models/nota.models.js');
    const { default: Vendedor } = await import('../../src/models/vendedor.models.js');
    const { default: Helado } = await import('../../src/models/helado.models.js');
    const { default: router } = await import('../../src/routes/nota.routes.js');
    const consultas = [];
    function seleccionar(filtro) {
        return notas.filter(n => {
            const creado = new Date(n.createdAt);
            return (!filtro._id || String(filtro._id) === n._id)
                && (!filtro.estado || filtro.estado === n.estado)
                && (!filtro.playa || filtro.playa === n.playa)
                && (!filtro.createdAt?.$gte || creado >= filtro.createdAt.$gte)
                && (!filtro.createdAt?.$lte || creado <= filtro.createdAt.$lte);
        });
    }
    t.mock.method(Nota.collection, 'findOne', async filtro => {
        consultas.push({ op: 'nota', filtro });
        return structuredClone(seleccionar(filtro)[0] ?? null);
    });
    t.mock.method(Nota.collection, 'find', (filtro, opciones) => {
        consultas.push({ op: 'lista', filtro, opciones });
        const filas = seleccionar(filtro);
        if (opciones.sort?.createdAt) {
            filas.sort((a, b) => (new Date(a.createdAt) - new Date(b.createdAt)) * opciones.sort.createdAt);
        }
        const inicio = opciones.skip ?? 0;
        return { toArray: async () => structuredClone(filas.slice(inicio, inicio + opciones.limit)) };
    });
    t.mock.method(Nota.collection, 'countDocuments', async filtro => {
        consultas.push({ op: 'conteo', filtro });
        return seleccionar(filtro).length;
    });
    for (const [Modelo, fila] of [[Vendedor, { _id: V, ...persona }], [Helado, maestro]]) {
        t.mock.method(Modelo.collection, 'find', ({ _id }, { projection }) => {
            const ids = _id.$in.map(String);
            consultas.push({ op: Modelo.modelName, ids, projection });
            const campos = fila && projection
                ? Object.fromEntries(['_id', ...Object.keys(projection)].map(k => [k, fila[k]]))
                : fila;
            return { toArray: async () => fila && ids.includes(fila._id) ? [structuredClone(campos)] : [] };
        });
    }
    return {
        get: ruta => solicitar(router, 'GET', ruta),
        detalle: sufijo => solicitar(router, 'GET', '/finalizadas/' + N + '/' + sufijo),
        consultas,
    };
}
