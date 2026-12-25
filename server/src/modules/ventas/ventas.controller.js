import Nota from '../notas/nota.models.js';
import { resumirVentas, ultimosDias } from './resumen.js';

const campos = 'estado fechaFinalizacion tipo turno catalogo.helado_id catalogo.nombre catalogo.cantidad_vendida '
    + 'catalogo.costo catalogo.precioBase catalogo.precioVenta';

// Estadísticas globales: no se filtra por quién creó o finalizó cada nota.
export const resumenDeVentas = async (req, res) => {
    try {
        const ahora = new Date();
        // Margen de un día sobre la zona horaria; el período exacto lo decide el cálculo.
        const desde = new Date(Date.parse(ultimosDias(ahora)[0] + 'T00:00:00Z') - 86400000);
        const [notas, notasSinFecha] = await Promise.all([
            Nota.find({ estado: 'finalizado', fechaFinalizacion: { $gte: desde } }).select(campos).lean(),
            // Finalizadas antes de registrar la fecha: se informa cuántas quedan fuera.
            Nota.countDocuments({ estado: 'finalizado', fechaFinalizacion: null }),
        ]);
        res.json({ ...resumirVentas(notas, ahora), notasSinFecha });
    } catch {
        res.status(500).json({ error: 'Error al obtener el resumen de ventas', detalle: 'No se pudo completar la operación.' });
    }
};
