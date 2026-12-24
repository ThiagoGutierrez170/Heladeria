import express from 'express';
import authenticate from '../../middlewares/autenticacion.js';
import autorizar from '../../middlewares/autorizar.js';
import heladoController from './helados.controller.js';

const Heladorouter = express.Router();
Heladorouter.use(authenticate, autorizar('administrador', 'usuario'));

Heladorouter.get('/', heladoController.obtenerHelado);

Heladorouter.get('/:id', heladoController.obtenerHeladoPorId);

Heladorouter.post('/', heladoController.crearHelado);

Heladorouter.put('/:id', heladoController.actualizarHelado);

Heladorouter.delete('/:id', autorizar('administrador'), heladoController.eliminarHelado);

export default Heladorouter;