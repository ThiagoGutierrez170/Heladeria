// Factura y detalles. Los importes salen del renglón; del maestro solo la imagen.
import Nota from './nota.models.js';
import { productosDe } from './productos-de-nota.js';
import { entregadas, importe, recargado } from './reglas-nota.js';

export const TraerFactura = async (req, res) => {
    try {
        const { id } = req.params;

        // Encuentra la nota por ID y popula el vendedor y el catálogo
        const nota = await Nota.findById(id)
            .populate('vendedor_id', 'nombre apellido');

        if (!nota || nota.estado !== 'finalizado') {
            return res.status(404).json({ error: 'Nota finalizada no encontrada' });
        }

        // Detalle de la factura, exclusivamente a precio base
        const productos = await productosDe(nota, 'imagen');
        const detallesFactura = nota.catalogo.map(item => {
            const cantidadTotal = entregadas(nota, item);
            const cantidadVendida = item.cantidad_vendida;

            return {
                imagen: productos.get(String(item.helado_id))?.imagen,
                nombre: item.nombre,
                cantidadTotal,
                cantidadVendida,
                gananciaBase: importe(cantidadVendida, item.precioBase)
            };
        });

        res.status(200).json({
            detallesFactura,
            gananciaTotalBase: nota.totalBase,
            vendedor: nota.vendedor_id ? { nombre: nota.vendedor_id.nombre, apellido: nota.vendedor_id.apellido } : null,
            playa: nota.playa,
            clima: nota.clima,
            createdAt: nota.createdAt
        });
    } catch {

        res.status(500).json({ error: 'Error al generar la factura', detalle: 'No se pudo completar la operación.' });
    }
};

// Controlador corregido: DetalleNota
export const DetalleNota = async (req, res) => {
    try {
        const { id } = req.params;
        const nota = await Nota.findById(id)
            .populate('vendedor_id', 'nombre apellido');

        if (!nota || nota.estado !== 'finalizado') {
            return res.status(404).json({ error: 'Nota finalizada no encontrada' });
        }

        const productos = await productosDe(nota, 'imagen');
        const detallesGanancias = nota.catalogo.map(item => {
            return {
                // CORRECCIÓN AQUÍ: Solo enviamos el ID como texto, no el objeto entero
                helado_id: item.helado_id,

                nombre: item.nombre,
                imagen: productos.get(String(item.helado_id))?.imagen,
                cantidadInicial: item.cantidad_inicial,
                totalRecargado: recargado(nota, item),
                cantidadOriginal: entregadas(nota, item),
                cantidadVendida: item.cantidad_vendida,

                precioUnitario: item.precioBase,
                subtotal: item.subtotal,

                gananciaMinima: importe(item.cantidad_vendida, item.costo),
                gananciaBase: importe(item.cantidad_vendida, item.precioBase),
                gananciaTotal: importe(item.cantidad_vendida, item.precioVenta)
            };
        });

        res.status(200).json({
            revision: nota.__v,
            detallesGanancias,
            recargas: nota.recargas,
            gananciaMinima: nota.totalCosto,
            gananciaBase: nota.totalBase,
            gananciaTotal: nota.totalVenta,
            vendedor_id: nota.vendedor_id ? { nombre: nota.vendedor_id.nombre, apellido: nota.vendedor_id.apellido } : null,
            playa: nota.playa,
            clima: nota.clima,
            fecha: nota.createdAt
        });
    } catch {

        res.status(500).json({ error: 'Error al obtener el detalle de la nota', detalle: 'No se pudo completar la operación.' });
    }
};

export const getDetalleNotaSupervisor = async (req, res) => {
    try {
        const { id } = req.params;
        const nota = await Nota.findOne({ _id: id, estado: 'finalizado' })
            .select('vendedor_id playa clima createdAt totalVenta catalogo.helado_id catalogo.nombre catalogo.cantidad_vendida catalogo.precioVenta')
            .populate('vendedor_id', 'nombre apellido');

        if (!nota) return res.status(404).json({ error: "Nota no encontrada" });

        // Mapeamos solo los datos permitidos para supervisores
        const productos = await productosDe(nota, 'imagen');
        const detallesVenta = nota.catalogo.map(item => ({
            nombre: item.nombre,
            imagen: productos.get(String(item.helado_id))?.imagen,
            cantidadVendida: item.cantidad_vendida,
            subtotalVenta: importe(item.cantidad_vendida, item.precioVenta)
        }));

        res.json({
            vendedor: nota.vendedor_id,
            playa: nota.playa,
            clima: nota.clima,
            fecha: nota.createdAt,
            detallesVenta,
            totalGeneralVenta: nota.totalVenta // Solo el total final de ventas
        });
    } catch {
        res.status(500).json({ error: "Error al obtener detalle para supervisor" });
    }
};
