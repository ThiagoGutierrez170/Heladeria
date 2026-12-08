import { campos, elegir, escribir } from './dom.js';

export const id = 'nota-17';
export const activa = '/nota/activas/' + id;
const vendedor = { _id: 'V', nombre: 'Vera', apellido: 'Prueba' };
const helado = { _id: 'H', nombre: 'Crema sintética', imagen: '/fixture.png' };
const datos = { vendedor_id: vendedor, playa: 'San José', clima: 'soleado' };
const item = { helado_id: helado, cantidad_inicial: 8, cantidadTotal: 8, recargas: [] };
export const nota = { ...datos, catalogo: [item] };
export const factura = { vendedor, playa: 'Evento', clima: 'lluvia', createdAt: '2026-01-02',
    detallesFactura: [{ nombre: helado.nombre, cantidadVendida: 8, gananciaBase: 24 }], gananciaTotalBase: 24 };
const maestros = {
    'GET /helado?estado=true': [helado],
    'GET /vendedor': [vendedor, { _id: 'W', nombre: 'Wanda', apellido: 'Prueba' }],
};
const generales = { vendedor_id: 'W', playa: 'Evento', clima: 'lluvia' };

export const formularios = [
    {
        nombre: 'apertura', inicio: '/agregar-nota', escritura: 'POST /nota',
        lecturas: { 'GET /helado?estado=activo': [helado], 'GET /vendedor': maestros['GET /vendedor'] },
        cuerpo: { ...generales, estado: 'activo', catalogo: [{ helado_id: 'H', nombre: helado.nombre,
            imagen: helado.imagen, cantidad_inicial: 8 }] },
        inicial: ['', '', '', ''], borrador: ['W', 'Evento', 'lluvia', '8'],
        destino: '/notas-activas', exito: 'Nota creada!', fallo: 'Hubo un problema al crear la nota.',
    },
    {
        nombre: 'edición', inicio: '/editar-nota/' + id, escritura: 'PUT ' + activa,
        lecturas: { ['GET ' + activa]: nota, ...maestros },
        cuerpo: { ...generales, catalogoNuevosDatos: [{ helado_id: 'H', cantidad_inicial: 7, recargas: [] }] },
        inicial: ['V', 'San José', 'soleado', '8'], borrador: ['W', 'Evento', 'lluvia', '7'],
        destino: '/notas-activas', exito: 'Actualizado', fallo: 'Error de prueba',
    },
    {
        nombre: 'recarga', inicio: '/recargar-catalogo/' + id, escritura: 'PUT /nota/recargar/' + id,
        lecturas: { 'GET /helado?estado=true': [helado], ['GET ' + activa]: { ...datos,
            catalogo: [{ ...item, cantidad_inicial: 7, cantidadTotal: 7 }] } },
        cuerpo: { recargas: { H: '3' } }, inicial: [''], borrador: ['3'],
        destino: '/notas-activas/', exito: 'Recarga Exitosa', fallo: 'Hubo un problema al recargar el catálogo',
    },
    {
        nombre: 'cierre', inicio: '/finalizar-nota/' + id, escritura: 'PUT ' + activa + '/finalizar',
        lecturas: { ['GET ' + activa]: { ...datos, catalogo: [{ ...item, cantidad_inicial: 7,
            recargas: [3], cantidadTotal: 10 }] } },
        cuerpo: { devoluciones: { H: 2 } }, inicial: [''], borrador: ['2'],
        destino: '/factura/' + id, exito: 'Nota Finalizada', fallo: 'Error de prueba',
    },
];

export function valores() {
    return campos('form input').map(input => input.value);
}
export async function completar(caso) {
    const combos = campos('form [role="combobox"]');
    for (let i = 0; i < combos.length; i++) await elegir(i, caso.borrador[i]);
    await escribir(document.querySelector('form input[type="number"]'), caso.borrador.at(-1));
}
