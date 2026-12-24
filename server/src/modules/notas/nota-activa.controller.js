// Lecturas de notas activas. La sesión y el rol se comprueban en el router.
import Nota from './nota.models.js';
import { recargado, sinHistorial } from './reglas-nota.js';
import { productosDe } from './productos-de-nota.js';

// Respuesta de la pantalla: nombre e imagen vigentes y cantidades acumuladas.
async function vistaActiva(nota, conHistorial) {
    const productos = await productosDe(nota, 'nombre imagen');
    const catalogo = nota.catalogo.map((item) => {
        const totalRecargado = recargado(nota, item);
        return {
            helado_id: productos.get(String(item.helado_id))
                ?? { _id: item.helado_id, nombre: 'Producto no disponible' },
            cantidad_inicial: item.cantidad_inicial,
            totalRecargado,
            cantidadTotal: item.cantidad_inicial + totalRecargado,
        };
    });
    return {
        ...(conHistorial ? nota.toObject() : sinHistorial(nota)),
        revision: nota.__v,
        catalogo,
    };
}

export async function traerNotaActiva(req, res) {
    try {
        const nota = await Nota.findOne({ _id: req.params.id, estado: 'activo' })
            .populate('vendedor_id', 'nombre apellido');

        if (!nota) {
            return res.status(404).json({ error: 'Nota activa no encontrada' });
        }

        // Recargar y finalizar trabajan solo con acumulados.
        const conHistorial = ['detalle', 'edicion'].includes(req.query.vista);

        res.status(200).json(await vistaActiva(nota, conHistorial));
    } catch {
        res.status(500).json({ error: 'Error al obtener la nota activa', detalle: 'No se pudo completar la operación.' });
    }
}

// Lista de notas activas (solo información)
export const ListaNotasActivas = async (req, res) => {
    try {
        const notasActivas = await Nota.find({ estado: 'activo' }).populate('vendedor_id', 'nombre apellido');
        res.status(200).json(notasActivas.map(sinHistorial));
    } catch {
        res.status(500).json({ error: 'Error al obtener notas activas', detalle: 'No se pudo completar la operación.' });
    }
};
