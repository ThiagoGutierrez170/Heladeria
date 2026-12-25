import assert from 'node:assert/strict';
import { campos, clic, elegir, escribir } from './dom.js';

export const id = 'nota-17';
export const activa = '/nota/activas/' + id;
const vendedor = { _id: 'V', nombre: 'Vera', apellido: 'Prueba' };
const helado = { tipo: 'helados', _id: 'H', nombre: 'Crema sintética', imagen: '/fixture.png' };
const datos = { revision: 4, tipo: 'helados', turno: 'dia', vendedor_id: vendedor, playa: 'San José' };
const item = { helado_id: helado, cantidad_inicial: 8, totalRecargado: 0, cantidadTotal: 8 };
export const nota = { ...datos, catalogo: [item], recargas: [] };
export const factura = { vendedor, playa: 'Evento', createdAt: '2026-01-02',
    detallesFactura: [{ nombre: helado.nombre, cantidadVendida: 8, gananciaBase: 24 }], gananciaTotalBase: 24 };
export const golosina = { _id: 'G', tipo: 'golosinas', nombre: 'Caramelo sintético', imagen: '/g.png' };
const maestros = {
    'GET /helado?estado=true': [helado, golosina],
    'GET /vendedor': [vendedor, { _id: 'W', nombre: 'Wanda', apellido: 'Prueba' }],
};
const generales = { vendedor_id: 'W', playa: 'Evento' };

export const formularios = [
    {
        nombre: 'apertura', inicio: '/agregar-nota', escritura: 'POST /nota',
        lecturas: { 'GET /helado?estado=activo': [helado, golosina], 'GET /vendedor': maestros['GET /vendedor'] },
        cuerpo: { ...generales, tipo: 'helados', turno: 'noche', estado: 'activo', catalogo: [{ helado_id: 'H', cantidad_inicial: 8 }] },
        inicial: ['', '', 'helados', 'dia', ''], borrador: ['W', 'Evento', 'helados', 'noche', '8'],
        destino: '/notas-activas', exito: 'Nota creada!', fallo: 'Error de prueba',
    },
    {
        nombre: 'edición', inicio: '/editar-nota/' + id, escritura: 'PUT ' + activa,
        lecturas: { ['GET ' + activa + '?vista=edicion']: nota, ...maestros },
        cuerpo: { ...generales, revision: 4, turno: 'noche', catalogoNuevosDatos: [{ helado_id: 'H', cantidad_inicial: 7 }], correcciones: [] },
        inicial: ['V', 'San José', 'dia', '8'], borrador: ['W', 'Evento', 'noche', '7'],
        destino: '/notas-activas', exito: 'Actualizado', fallo: 'Error de prueba',
    },
    {
        nombre: 'recarga', inicio: '/recargar-catalogo/' + id, escritura: 'PUT /nota/recargar/' + id,
        lecturas: { 'GET /helado?estado=true': [helado, golosina], ['GET ' + activa]: { ...datos,
            catalogo: [{ ...item, cantidad_inicial: 7, cantidadTotal: 7 }] } },
        cuerpo: { revision: 4, recargas: { H: 3 } }, inicial: [''], borrador: ['3'],
        destino: '/notas-activas/', exito: 'Recarga Exitosa', fallo: 'Hubo un problema al recargar el catálogo',
    },
    {
        nombre: 'cierre', inicio: '/finalizar-nota/' + id, escritura: 'PUT ' + activa + '/finalizar',
        lecturas: { ['GET ' + activa]: { ...datos, catalogo: [{ ...item, cantidad_inicial: 7,
            totalRecargado: 3, cantidadTotal: 10 }] } },
        cuerpo: { revision: 4, devoluciones: { H: 2 } }, inicial: [''], borrador: ['2'],
        destino: '/factura/' + id, exito: 'Nota Finalizada', fallo: 'Error de prueba',
    },
];

// Los grupos de opciones visibles (B11) no son inputs: exponen su selección en data-valor.
export function valores() {
    return campos('form input, form [data-valor]').map(campo => campo.dataset.valor ?? campo.value);
}
export async function completar(caso) {
    const selectores = campos('form [role="combobox"], form [data-valor]');
    let combo = 0;
    for (let i = 0; i < selectores.length; i++) {
        if (selectores[i].dataset.valor === undefined) {
            await elegir(combo++, caso.borrador[i]);
            continue;
        }
        const opcion = [...selectores[i].querySelectorAll('button')].find(b => b.value === caso.borrador[i]);
        assert.ok(opcion, 'Opción ' + caso.borrador[i]);
        await clic(opcion);
    }
    await escribir(document.querySelector('form input[type="number"]'), caso.borrador.at(-1));
}
