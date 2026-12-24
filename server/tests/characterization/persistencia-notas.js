import assert from 'node:assert/strict';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';

export const N = '000000000000000000000010';
export const V = '000000000000000000000020';
export const H1 = '000000000000000000000031';
export const G1 = '000000000000000000000033';
export const H2 = '000000000000000000000032';
const copia = dato => JSON.parse(JSON.stringify(dato));

// El tercer argumento describe entregas previas. nota() las convierte en operaciones.
export function linea(helado_id, cantidad_inicial, recargas) {
    return { helado_id, cantidad_inicial, ...(recargas && { recargas }) };
}

export function cantidades(doc, helado_id) {
    return doc.recargas.flatMap(r => r.productos).filter(p => p.helado_id === helado_id).map(p => p.cantidad);
}

export function nota(catalogo, campos = {}) {
    const filas = catalogo.map(({ recargas, ...r }, i) => ({ _id: (64 + i).toString(16).padStart(24, '0'), ...r }));
    const recargas = catalogo.flatMap(r => (r.recargas ?? []).map(cantidad => ({ helado_id: r.helado_id, cantidad })))
        .map((producto, i) => ({ _id: (128 + i).toString(16).padStart(24, '0'),
            fecha: '2026-01-15T1' + i + ':00:00.000Z', productos: [producto] }));
    return { _id: N, vendedor_id: V, tipo: 'helados', turno: 'dia', playa: 'Evento', clima: 'nublado', catalogo: filas, recargas, __v: 0, ...campos };
}

export function apertura() {
    return { vendedor_id: V, playa: 'Evento', clima: 'nublado', catalogo: [linea(H1, 8)] };
}

// Aplicar únicamente las escrituras emitidas por save() en estos escenarios.
// El filtro de versión se respeta solo si Mongoose lo incluyó.
function actualizar(anterior, cambio) {
    const siguiente = copia(anterior);
    for (const [operador, campos] of Object.entries(cambio)) {
        for (const [ruta, valor] of Object.entries(campos)) {
            const partes = ruta.split('.');
            const clave = partes.pop();
            const padre = partes.reduce((objeto, parte) => objeto[parte], siguiente);
            switch (operador) {
                case '$set': padre[clave] = copia(valor); break;
                case '$inc':
                    assert.equal(ruta, '__v');
                    padre[clave] += valor;
                    break;
                case '$push':
                    assert.deepEqual(Object.keys(valor), ['$each']);
                    (padre[clave] ??= []).push(...copia(valor.$each));
                    break;
                default: assert.fail('Operador de escritura sin soporte: ' + operador);
            }
        }
    }
    return siguiente;
}

export async function preparar(t, { rol = 'usuario', notas = [], preciosH1 = {} } = {}) {
    aislarPersistencia(t);
    const pedir = await comoRol(t, rol);
    const { default: Helado } = await import('../../src/modules/productos/helado.models.js');
    const { default: Vendedor } = await import('../../src/modules/vendedores/vendedor.models.js');
    const { default: Nota } = await import('../../src/modules/notas/nota.models.js');
    const { default: router } = await import('../../src/modules/notas/nota.routes.js');
    t.mock.method(Nota, 'init', async () => Nota); // Colección e índice simulados abajo.
    const vendedor = { _id: V, nombre: 'Ada', apellido: 'Prueba' };
    const productos = [
        { _id: H1, nombre: 'Producto A', costo: 2, precioBase: 3, precioVenta: 5, ...preciosH1 },
        { _id: H2, nombre: 'Producto B', costo: 4, precioBase: 6, precioVenta: 9 },
        { _id: G1, tipo: 'golosinas', nombre: 'Caramelo', costo: 2, precioBase: 3, precioVenta: 5 },
    ].map(p => new Helado({ tipo: 'helados', ...p, estado: true, __v: 0 }));

    // Cada lectura entrega una copia independiente. Solo una escritura confirmada cambia el mapa.
    const guardados = new Map();
    const productosGuardados = new Map();
    const ganchos = {};
    const erroresDelDoble = [];
    t.after(() => assert.deepEqual(erroresDelDoble, []));
    for (const [Modelo, mapa, iniciales] of [
        [Nota, guardados, notas.map(n => new Nota(n))],
        [Helado, productosGuardados, productos],
    ]) {
        for (const doc of iniciales) mapa.set(String(doc._id), copia(doc));
        t.mock.method(Modelo.collection, 'findOne', async ({ _id, estado, claveAlta, creador }) => {
            await ganchos['leer' + Modelo.modelName]?.(String(_id));
            const documento = claveAlta ? [...mapa.values()].find(n => n.claveAlta === claveAlta && n.creador === String(creador)) : mapa.get(String(_id));
            return copia(documento && (!estado || documento.estado === estado) ? documento : null);
        });
        if (Modelo === Helado) continue; // El arnés rechaza toda escritura de productos.
        t.mock.method(Modelo.collection, 'updateOne', async (filtro, cambio) => {
            await ganchos[Modelo.modelName]?.(String(filtro._id));
            try {
                assert.deepEqual(Object.keys(filtro).sort(), ['__v', '_id', 'estado']);
                const id = String(filtro._id);
                const anterior = mapa.get(id);
                if (!anterior || filtro.estado !== anterior.estado || ('__v' in filtro && filtro.__v !== anterior.__v)) {
                    return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
                }
                mapa.set(id, actualizar(anterior, cambio));
                return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
            } catch (error) {
                erroresDelDoble.push(error.message);
                throw error;
            }
        });
    }
    t.mock.method(Nota.collection, 'insertOne', async doc => {
        const id = String(doc._id);
        await ganchos.insertar?.();
        if ([...guardados.values()].some(n => n.claveAlta === doc.claveAlta && n.creador === String(doc.creador))) {
            throw Object.assign(new Error('Duplicado'), { code: 11000 });
        }
        assert.ok(!guardados.has(id));
        guardados.set(id, copia(doc));
        return { acknowledged: true, insertedId: doc._id };
    });
    t.mock.method(Nota.collection, 'find', filtro => {
        assert.deepEqual(filtro, { estado: 'activo' });
        return { toArray: async () => copia([...guardados.values()].filter(n => n.estado === filtro.estado)) };
    });
    // populate real, con los campos de las dos proyecciones utilizadas por lista y detalle.
    for (const [Modelo, filas, campos] of [
        [Vendedor, [vendedor], ['nombre', 'apellido']],
        [Helado, productos, ['nombre', 'imagen']],
    ]) {
        t.mock.method(Modelo.collection, 'find', ({ _id }, { projection }) => {
            // Proyecciones admitidas, comparadas de forma exacta: tipo (escrituras), nombre y precios
            // (cierre), imagen (factura y detalles finalizados) y nombre/imagen (activa y vendedor).
            const precios = Modelo === Helado && Boolean(projection.costo);
            const seleccionados = Modelo !== Helado ? campos : projection.tipo ? ['tipo']
                : precios ? ['nombre', 'costo', 'precioBase', 'precioVenta']
                    : projection.nombre ? campos : ['imagen'];
            assert.deepEqual(projection, Object.fromEntries(seleccionados.map(c => [c, 1])));
            const ids = _id.$in.map(String);
            return { toArray: async () => {
                if (precios) for (const id of ids) await ganchos.leerHelado?.(id);
                return copia(filas.filter(f => ids.includes(String(f._id))).map(f =>
                    Object.fromEntries(['_id', ...seleccionados].map(c => [c, f[c]]))));
            } };
        });
    }
    t.mock.method(Nota.collection, 'findOneAndDelete', async ({ _id, __v, estado }) => {
        const id = String(_id);
        const anterior = guardados.get(id) ?? null;
        if (anterior?.__v !== __v || anterior?.estado !== estado) return null;
        guardados.delete(id);
        return copia(anterior);
    });
    return {
        solicitar: (metodo, ruta, body) => pedir(router, metodo, ruta, body),
        pedir: (metodo, ruta, body) => {
            const id = ruta.split('/').find(x => /^[a-f0-9]{24}$/.test(x));
            return pedir(router, metodo, ruta, { claveOperacion: crypto.randomUUID(), revision: guardados.get(id)?.__v ?? 0, ...body });
        },
        leer: (id = N) => guardados.has(id) ? copia(Nota.hydrate(guardados.get(id))) : null,
        todas: () => copia([...guardados.values()]),
        ganchos,
        // Deja una referencia sin producto maestro.
        borrar(id) {
            productos.splice(productos.findIndex(p => String(p._id) === id), 1);
            productosGuardados.delete(id);
        },
        // Modifica el catálogo maestro sintético, como lo haría una edición de producto.
        maestro(id, cambios) {
            productos.find(p => String(p._id) === id).set(cambios);
            productosGuardados.set(id, { ...productosGuardados.get(id), ...cambios });
        },
    };
}
