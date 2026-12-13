import express from 'express';
import authenticate from '../../config/jwt.config.js';
import autorizar from '../../config/autorizar.js';
import heladoController from '../controllers/helados.controller.js';

const Heladorouter = express.Router();
Heladorouter.use(authenticate, autorizar('administrador', 'usuario'));

Heladorouter.get('/', heladoController.obtenerHelado);

Heladorouter.get('/:id', heladoController.obtenerHeladoPorId);

Heladorouter.post('/', heladoController.crearHelado);

Heladorouter.put('/:id', heladoController.actualizarHelado);

Heladorouter.delete('/:id', autorizar('administrador'), heladoController.eliminarHelado);

Heladorouter.put('/recargar/:id', heladoController.recargarHelados);

export default Heladorouter;