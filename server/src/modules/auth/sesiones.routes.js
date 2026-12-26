import express from 'express';
import authenticate from '../../middlewares/autenticacion.js';
import limitarLogin from '../../middlewares/limitar-login.js';
import { login, logout, verificarSesion } from './sesiones.controller.js';

const sesionesRouter = express.Router();

sesionesRouter.post('/login', limitarLogin, login);
sesionesRouter.post('/logout', authenticate, logout);
sesionesRouter.get('/verificar-sesion', authenticate, verificarSesion);

export default sesionesRouter;
