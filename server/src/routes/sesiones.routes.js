import express from 'express';
import authenticate from '../../config/jwt.config.js';
import { login, logout, verificarSesion } from '../controllers/sesiones.controller.js';

const sesionesRouter = express.Router();
const intentos = new Map();
let finVentana = 0;

function limitarLogin(req, res, next) {
    const ahora = Date.now();
    if (ahora >= finVentana) {
        intentos.clear();
        finVentana = ahora + 15 * 60 * 1000;
    }
    const ip = req.ip;
    const cantidad = intentos.get(ip) ?? 0;
    if (cantidad >= 30 || (!cantidad && intentos.size >= 10000)) {
        res.set('Retry-After', String(Math.ceil((finVentana - ahora) / 1000)));
        return res.status(429).json({ error: 'Demasiados intentos de acceso' });
    }
    intentos.set(ip, cantidad + 1);
    next();
}

sesionesRouter.post('/login', limitarLogin, login);
sesionesRouter.post('/logout', authenticate, logout);
sesionesRouter.get('/verificar-sesion', authenticate, verificarSesion);

export default sesionesRouter;
