import assert from 'node:assert/strict';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';

export const N = '000000000000000000000010';
export const V = '000000000000000000000020';
export const H1 = '000000000000000000000031';
export const H2 = '000000000000000000000032';
const copia = dato => JSON.parse(JSON.stringify(dato));

export function linea(helado_id, cantidad_inicial, recargas = []) {
    return { helado_id, cantidad_inicial, recargas };
}

export function nota(catalogo, campos = {}) {
    const filas = catalogo.map((r, i) => ({ _id: (64 + i).toString(16).padStart(24, '0'), ...r }));
    return { _id: N, vendedor_id: V, playa: 'Evento', clima: 'nublado', catalogo: filas, __v: 0, ...campos };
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
                    padre[clave].push(...copia(valor.$each));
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
    const { default: Helado } = await import('../../src/models/helado.models.js');
    const { default: Vendedor } = await import('../../src/models/vendedor.models.js');
    const { default: Nota } = await import('../../src/models/nota.models.js');
    const { default: router } = await import('../../src/routes/nota.routes.js');
    const vendedor = { _id: V, nombre: 'Ada', apellido: 'Prueba' };
    const productos = [
        { _id: H1, nombre: 'Producto A', costo: 2, precioBase: 3, precioVenta: 5, ...preciosH1 },
        { _id: H2, nombre: 'Producto B', costo: 4, precioBase: 6, precioVenta: 9 },
    ].map(p => new Helado({ ...p, stock: 30, cantidadCaja: 1, estado: true, __v: 0 }));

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
        t.mock.method(Modelo.collection, 'findOne', async ({ _id, estado }) => {
            const documento = mapa.get(String(_id));
            return copia(documento && (!estado || documento.estado === estado) ? documento : null);
        });
        t.mock.method(Modelo.collection, 'updateOne', async (filtro, cambio) => {
            await ganchos[Modelo.modelName]?.(String(filtro._id));
            try {
                assert.ok(Object.keys(filtro).every(k => ['_id', '__v'].includes(k)));
                const id = String(filtro._id);
                const anterior = mapa.get(id);
                if (!anterior || ('__v' in filtro && filtro.__v !== anterior.__v)) {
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
            assert.deepEqual(projection, Object.fromEntries(campos.map(c => [c, 1])));
            const ids = _id.$in.map(String);
            const seleccion = filas.filter(f => ids.includes(String(f._id))).map(f =>
                Object.fromEntries(['_id', ...campos].map(c => [c, f[c]])));
            return { toArray: async () => copia(seleccion) };
        });
    }
    t.mock.method(Nota.collection, 'findOneAndDelete', async ({ _id }) => {
        const id = String(_id);
        const anterior = guardados.get(id) ?? null;
        guardados.delete(id);
        return copia(anterior);
    });
    return {
        pedir: (metodo, ruta, body) => pedir(router, metodo, ruta, body),
        leer: (id = N) => copia(guardados.get(id) ?? null),
        todas: () => copia([...guardados.values()]),
        stock: id => productosGuardados.get(id).stock,
        ganchos,
    };
}
