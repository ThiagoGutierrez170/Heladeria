import Helado from '../../models/helado.models.js';

// Se consulta aparte del renglón para conservar el ID aunque el producto ya no exista.
export async function productosDe(nota, campos) {
    const productos = await Helado.find({ _id: { $in: nota.catalogo.map(item => item.helado_id) } }, campos);
    return new Map(productos.map(producto => [String(producto._id), producto]));
}
