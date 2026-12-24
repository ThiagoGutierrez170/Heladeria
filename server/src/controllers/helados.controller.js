// heladoController.js

import Helado, { tiposProducto } from '../models/helado.models.js';
import Nota from '../models/nota.models.js';
import mongoose from 'mongoose';
import { camposPrecio, errorPrecios } from '../models/precios.js';

const camposEditables = ['nombre', 'imagen', 'costo', 'precioBase', 'precioVenta', 'estado'];
const proyeccion = [...camposEditables, 'tipo', 'createdAt', 'updatedAt', '__v'].join(' ');

const heladoController = {
    crearHelado: async (req, res) => {
        try {
            // Se puede confiar en la validación del modelo/Mongoose para el 400
            if (Object.keys(req.body).some(campo => ![...camposEditables, 'tipo', '_id'].includes(campo))) {
                return res.status(400).json({ error: 'Campo de producto inválido' });
            }
            const motivo = errorPrecios(req.body);
            if (motivo) return res.status(400).json({ error: motivo });
            const nuevoHelado = await Helado.create(req.body);
            return res.status(201).json(nuevoHelado);
        } catch (error) {
            // Manejo específico de error de validación de Mongoose
            if (error.name === 'ValidationError') {
                return res.status(400).json({ 
                    error: 'Error de validación al crear el helado', 
                    detalle: 'Compruebe los datos del producto.'
                });
            }
            return res.status(500).json({ error: 'Error al crear el helado', detalle: 'No se pudo completar la operación.' });
        }
    },

    obtenerHelado: async (req, res) => {
        try {
            const tipo = req.query?.tipo;
            if (tipo !== undefined && !tiposProducto.includes(tipo)) {
                return res.status(400).json({ error: 'Tipo de producto inválido' });
            }
            const filtro = tipo === undefined ? { estado: true } : { estado: true, tipo };
            const helados = await Helado.find(filtro, proyeccion)
                .sort({ precioVenta: 1 });
            res.json(helados);
        } catch {
            res.status(500).json({ error: 'Error al obtener helados', detalle: 'No se pudo completar la operación.' });
        }
    },

    obtenerHeladoPorId: async (req, res) => {
        try {
            const { id } = req.params;
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
            const helado = await Helado.findById(id, proyeccion);
            if (!helado) {
                return res.status(404).json({ error: 'Helado no encontrado' });
            }
            res.json(helado);
        } catch (error) {
            // Mongoose CastError si el ID tiene el formato incorrecto (ej. demasiado corto)
             if (error.name === 'CastError') {
                 return res.status(400).json({ error: 'ID de helado inválido.' });
             }
            res.status(500).json({ error: 'Error al obtener el helado', detalle: 'No se pudo completar la operación.' });
        }
    },

    actualizarHelado: async (req, res) => {
        try {
            const { id } = req.params;
            
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
            
            if ('tipo' in req.body) {
                return res.status(409).json({ error: 'El tipo del producto es inmutable' });
            }
            if (Object.keys(req.body).some(campo => !camposEditables.includes(campo))) {
                return res.status(400).json({ error: 'Campo de producto inválido' });
            }

            // Los precios se cambian juntos: así una sola escritura conserva el orden,
            // también ante dos ediciones simultáneas.
            if (camposPrecio.some(campo => campo in req.body)) {
                const motivo = errorPrecios(req.body);
                if (motivo) return res.status(400).json({ error: motivo });
            }

            const heladoActualizado = await Helado.findByIdAndUpdate(
                id, 
                req.body, 
                { 
                    new: true, projection: proyeccion,
                    runValidators: true, // <--- ¡CRÍTICO! Aplica las reglas del Schema al actualizar
                    context: 'query' // Necesario para algunas validaciones
                }
            );

            if (!heladoActualizado) {
                return res.status(404).json({ error: 'Helado no encontrado' });
            }
            
            return res.status(200).json(heladoActualizado);
        } catch (error) {
            // Manejo específico de error de validación (la causa principal del 400)
            if (error.name === 'ValidationError') {
                return res.status(400).json({ 
                    error: 'Error de validación al actualizar el helado', 
                    detalle: 'Compruebe los datos del producto.'
                });
            }
             if (error.name === 'CastError') {
                 return res.status(400).json({ error: 'ID de helado inválido.' });
             }
            return res.status(500).json({ error: 'Error interno del servidor', detalle: 'No se pudo completar la operación.' });
        }
    },

    eliminarHelado: async (req, res) => {
        try {
            const { id } = req.params;
    
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
    
            // La verificación de notas asociadas está BIEN y retorna 400.
            const notasAsociadas = await Nota.findOne({ 'catalogo.helado_id': id });
    
            if (notasAsociadas) {
                return res.status(400).json({
                    error: 'No se puede eliminar el helado',
                    // Ajusté el detalle para que sea el mensaje que ve el usuario en el frontend
                    message: 'Este helado está asociado a una o más notas y no se puede eliminar.' 
                });
            }
    
            const heladoEliminado = await Helado.findByIdAndDelete(id, { projection: proyeccion });
    
            if (!heladoEliminado) {
                return res.status(404).json({ error: 'Helado no encontrado' });
            }
    
            return res.status(200).json({ mensaje: 'Helado eliminado con éxito', heladoEliminado });
        } catch (error) {
            // Aseguramos que la eliminación capture errores de servidor o de formato de ID
            if (error.name === 'CastError') {
                 return res.status(400).json({ error: 'ID de helado inválido.' });
            }

            return res.status(500).json({ error: 'Error al eliminar el helado', detalle: 'No se pudo completar la operación.' });
        }
    },
};

export default heladoController;