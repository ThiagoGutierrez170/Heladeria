import mongoose from 'mongoose';
import Vendedor, { errorAnioNacimiento } from './vendedor.models.js';
import Nota from '../notas/nota.models.js';

const vendedorController = {
    crearVendedor: async (req, res) => {
        try {
            const { nombre, apellido, anioNacimiento, ci, estado } = req.body;
            if (!nombre || !apellido || !ci || !estado) {
                return res.status(400).json({ error: 'Faltan datos obligatorios' });
            }
            const motivo = errorAnioNacimiento(anioNacimiento);
            if (motivo) return res.status(400).json({ error: motivo });
            const nuevoVendedor = await Vendedor.create(req.body);
            return res.status(201).json(nuevoVendedor);
        } catch {
            return res.status(400).json({ error: 'Error al crear el vendedor', detalle: 'No se pudo completar la operación.' });
        }
    },

    obtenerVendedor: async (req, res) => {
        try {
            const vendedores = await Vendedor.find().sort({ estado: -1 });
            res.json(vendedores);
        } catch {
            res.status(500).json({ error: 'Error al obtener vendedores', detalle: 'No se pudo completar la operación.' });
        }
    },

    obtenerVendedorPorId: async (req, res) => {
        try {
            const { id } = req.params;
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
            const vendedor = await Vendedor.findById(id);
            if (!vendedor) {
                return res.status(404).json({ error: 'Vendedor no encontrado' });
            }
            res.json(vendedor);
        } catch {
            res.status(500).json({ error: 'Error al obtener el vendedor', detalle: 'No se pudo completar la operación.' });
        }
    },

    actualizarVendedor: async (req, res) => {
        try {
            const { id } = req.params;
            
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'ID de vendedor inválido' });
            }

            // CAMBIO: Usamos 'let' para poder modificar 'estado' si viene como string "on"/"off"
            let { nombre, apellido, anioNacimiento, ci, estado } = req.body;

            // Corrección para checkbox HTML/React
            if (estado === 'on') estado = true;
            if (estado === 'off') estado = false;

            if (!nombre) return res.status(400).json({ error: 'El campo Nombre es obligatorio' });
            if (!apellido) return res.status(400).json({ error: 'El campo Apellido es obligatorio' });
            if (!ci) return res.status(400).json({ error: 'El campo CI es obligatorio' });

            if (estado === undefined || estado === null) {
                return res.status(400).json({ error: 'El campo Estado es obligatorio' });
            }

            const motivo = errorAnioNacimiento(anioNacimiento);
            if (motivo) return res.status(400).json({ error: motivo });

            // Objeto limpio para actualizar
            const datosParaActualizar = {
                nombre,
                apellido,
                ci,
                estado
            };
            // Ausente: no se toca. Vacío: se borra el dato.
            if (anioNacimiento !== undefined) {
                datosParaActualizar.anioNacimiento = anioNacimiento === '' ? null : anioNacimiento;
            }

            const vendedorActualizado = await Vendedor.findByIdAndUpdate(
                id, 
                datosParaActualizar, 
                { new: true, runValidators: true } 
            );

            if (!vendedorActualizado) {
                return res.status(404).json({ error: 'Vendedor no encontrado en la base de datos' });
            }

            return res.status(200).json(vendedorActualizado);

        } catch (error) {
            if (error.code === 11000) {
                return res.status(400).json({ error: 'El número de CI ya está registrado por otro vendedor.' });
            }
            return res.status(500).json({ error: 'Error interno al actualizar el vendedor', detalle: 'No se pudo completar la operación.' });
        }
    },

    eliminarVendedor: async (req, res) => {
        try {
            const { id } = req.params;

            // Verifica si el ID es válido
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
    
            // Verifica si el vendedor está relacionado con alguna nota
            const notasAsociadas = await Nota.findOne({ vendedor_id: id });
    
            if (notasAsociadas) {
                return res.status(400).json({
                    error: 'No se puede eliminar el vendedor',
                    detalle: 'Este vendedor está asociado a una o más notas y no se puede eliminar'
                });
            }
    
            // Si no tiene dependencias, procede con la eliminación
            const vendedorEliminado = await Vendedor.findByIdAndDelete(id);
    
            if (!vendedorEliminado) {
                return res.status(404).json({ error: 'Vendedor no encontrado' });
            }
    
            return res.status(200).json({ mensaje: 'Vendedor eliminado con éxito', vendedorEliminado });
        } catch {

            return res.status(500).json({ error: 'Error al eliminar el vendedor', detalle: 'No se pudo completar la operación.' });
        }
    }
};

export default vendedorController;
