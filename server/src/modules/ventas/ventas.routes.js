import express from 'express';
import authenticate from '../../middlewares/autenticacion.js';
import autorizar from '../../middlewares/autorizar.js';
import { resumenDeVentas } from './ventas.controller.js';

const ventasRouter = express.Router();
ventasRouter.use(authenticate, autorizar('administrador', 'usuario'));

ventasRouter.get('/resumen', resumenDeVentas);

export default ventasRouter;
