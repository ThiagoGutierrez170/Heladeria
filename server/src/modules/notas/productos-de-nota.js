import mongoose from 'mongoose';
import Helado, { tiposProducto } from '../productos/helado.models.js';

// Se consulta aparte del renglón para conservar el ID aunque el producto ya no exista.
export async function productosDe(nota, campos) {
    const productos = await Helado.find({ _id: { $in: nota.catalogo.map(item => item.helado_id) } }, campos);
    return new Map(productos.map(producto => [String(producto._id), producto]));
}

export async function comprobarProductos(ids, tipo) {
    if (!ids.every(id => mongoose.isObjectIdOrHexString(id))) {
        return { codigo: 400, error: 'ID de producto inválido' };
    }
    const unicos = [...new Set(ids.map(id => String(id).toLowerCase()))];
    if (unicos.length !== ids.length) return { codigo: 400, error: 'Producto repetido' };
    const productos = await Helado.find({ _id: { $in: unicos } }, 'tipo');
    if (productos.length !== unicos.length) return { codigo: 404, error: 'Producto no encontrado' };
    if (!tiposProducto.includes(tipo) || productos.some(p => p.tipo !== tipo)) {
        return { codigo: 400, error: 'El producto no corresponde al tipo de la nota' };
    }
}
