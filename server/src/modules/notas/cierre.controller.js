// Finalización y corrección de cantidades vendidas.
import { camposPrecio, errorPrecios } from '../productos/precios.js';
import { guardar } from './operaciones-nota.js';
import { productosDe } from './productos-de-nota.js';
import { entregadas, liquidar, sinHistorial } from './reglas-nota.js';

// Finalizar una nota activa
export const FinalizarNota = async (req, res) => {
    const { devoluciones } = req.body; // Cantidad devuelta para cada helado
    const nota = req.nota;

    if (!devoluciones || typeof devoluciones !== 'object' || Array.isArray(devoluciones)
        || Object.keys(devoluciones).some(id => !nota.catalogo.some(item => String(item.helado_id) === id))) {
        return res.status(400).json({ error: 'Devoluciones inválidas' });
    }
    // Procesa cada item en el catálogo de la nota
    for (let item of nota.catalogo) {
        const heladoId = item.helado_id.toString();
        const cantidadDevuelta = Object.hasOwn(devoluciones, heladoId) ? devoluciones[heladoId] : 0; // Devolución del frontend para este helado

        // Calcula cantidad total disponible (inicial + recargas)
        const cantidadTotal = entregadas(nota, item);

        // Asegúrate de que la cantidad devuelta no exceda la cantidad total
        if (!Number.isSafeInteger(cantidadDevuelta) || cantidadDevuelta < 0 || cantidadDevuelta > cantidadTotal) {
            return res.status(400).json({ error: `La cantidad devuelta para el helado ${heladoId} debe ser un entero entre 0 y ${cantidadTotal}` });
        }

        // Calcula y asigna cantidad vendida
        item.cantidad_devuelta = cantidadDevuelta;
        item.cantidad_vendida = cantidadTotal - cantidadDevuelta;
    }

    // El nombre y los precios vigentes al finalizar quedan fijados en cada renglón. Cada producto se lee
    // completo, pero la consulta no es una foto única del catálogo ni es atómica con la nota.
    const vigentes = await productosDe(nota, ['nombre', ...camposPrecio].join(' '));
    for (const item of nota.catalogo) {
        const producto = vigentes.get(String(item.helado_id));
        if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
        const motivo = errorPrecios(producto);
        if (motivo) return res.status(400).json({ error: 'No se puede liquidar: revise los precios del producto. ' + motivo });
        for (const campo of ['nombre', ...camposPrecio]) item[campo] = producto[campo];
    }
    liquidar(nota);

    // Cambia el estado de la nota a 'finalizado'
    nota.estado = 'finalizado';
    nota.fechaFinalizacion = new Date();
    const confirmacion = await guardar(nota, req);

    res.status(200).json({ message: 'Nota finalizada correctamente', confirmacion });
};

// Editar una nota finalizada
export const EditarFinalizado = async (req, res) => {
    const { heladoId, cantidadVendida } = req.body;

    if (!heladoId || cantidadVendida === undefined) {
        return res.status(400).json({ error: 'heladoId y cantidadVendida son requeridos' });
    }

    // Validación básica
    if (!Number.isSafeInteger(cantidadVendida) || cantidadVendida < 0) {
        return res.status(400).json({ error: 'La cantidad vendida debe ser un número positivo' });
    }

    const nota = req.nota;

    // Buscamos el ítem específico
    const itemAModificar = nota.catalogo.find(h => h.helado_id.toString() === heladoId);
    if (!itemAModificar) {
        return res.status(404).json({ error: 'Helado no encontrado en la nota' });
    }

    if (cantidadVendida > entregadas(nota, itemAModificar)) {
        return res.status(400).json({ error: 'La cantidad vendida no puede ser mayor que la cantidad entregada' });
    }

    // 1. Actualizamos la cantidad
    itemAModificar.cantidad_vendida = cantidadVendida;
    itemAModificar.cantidad_devuelta = entregadas(nota, itemAModificar) - cantidadVendida;

    // 2. Recalculamos con los precios guardados al finalizar
    liquidar(nota);

    const confirmacion = await guardar(nota, req);

    res.status(200).json({ mensaje: 'Nota actualizada correctamente', nota: sinHistorial(nota), confirmacion });
};
