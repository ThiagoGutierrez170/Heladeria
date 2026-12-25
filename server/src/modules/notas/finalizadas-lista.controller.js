// Listados paginados de notas finalizadas, general y de supervisor.
import Nota from './nota.models.js';

// Lista de notas finalizadas (información y cálculos de ganancias base total)
// Lista de notas finalizadas (usando cantidad vendida para calcular la ganancia base total)
export const ListaNotasFinalizada = async (req, res) => {
    try {
        // 1. Obtener parámetros de la query
        const { page = 1, limit = 20, playa, startDate, endDate } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // 2. Construir el objeto de búsqueda (Query Dinámica)
        let query = { estado: 'finalizado' };

        // Filtro por Playa
        if (playa && playa.trim() !== "") {
            query.playa = playa;
        }

        // Filtro por Rango de Fechas
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) {
                query.createdAt.$gte = new Date(startDate); // Desde las 00:00:00 de esa fecha
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999); // Hasta el último milisegundo de ese día
                query.createdAt.$lte = end;
            }
        }

        // 3. Ejecutar la consulta con el objeto 'query' dinámico
        const notasFinalizadas = await Nota.find(query)
            .populate('vendedor_id', 'nombre apellido')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // 4. Obtener el total basado en la MISMA query (importante para la paginación)
        const totalNotas = await Nota.countDocuments(query);

        const notasConGanancias = notasFinalizadas.map(nota => {
            return {
                _id: nota._id,
                vendedor_id: nota.vendedor_id,
                playa: nota.playa,
                turno: nota.turno,
                createdAt: nota.createdAt,
                gananciaBaseTotal: nota.totalBase,
            };
        });

        res.status(200).json({
            notas: notasConGanancias,
            totalRecords: totalNotas,
            totalPages: Math.ceil(totalNotas / parseInt(limit)),
            currentPage: parseInt(page)
        });
    } catch {
        res.status(500).json({ error: 'Error al obtener notas finalizadas', detalle: 'No se pudo completar la operación.' });
    }
};

export const ListaNotasSupervisor = async (req, res) => {
    try {
        const { page = 1, limit = 20, playa, startDate, endDate } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Filtro base: solo notas finalizadas
        let query = { estado: 'finalizado' };

        // Filtro por Playa
        if (playa && playa !== "") {
            query.playa = playa;
        }

        // Filtro por Rango de Fechas
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999); // Incluir todo el día final
                query.createdAt.$lte = end;
            }
        }

        const notasFinalizadas = await Nota.find(query)
            .select('vendedor_id playa turno createdAt totalVenta')
            .populate('vendedor_id', 'nombre apellido')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const totalNotas = await Nota.countDocuments(query);

        const notasParaSupervisor = notasFinalizadas.map(nota => ({
            _id: nota._id,
            vendedor_id: nota.vendedor_id, // Para que el frontend acceda a nombre/apellido
            playa: nota.playa,
            turno: nota.turno,
            createdAt: nota.createdAt,
            recaudacionTotal: nota.totalVenta
        }));

        res.status(200).json({
            notas: notasParaSupervisor,
            totalRecords: totalNotas,
            totalPages: Math.ceil(totalNotas / parseInt(limit)),
            currentPage: parseInt(page)
        });
    } catch {
        res.status(500).json({ error: 'Error al obtener listado' });
    }
};
