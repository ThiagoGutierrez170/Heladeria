// Composición de Express. Importarla o crear la aplicación no abre conexiones ni escribe en la base.
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import vendedorRouter from './modules/vendedores/vendedor.routes.js';
import heladoRouter from './modules/productos/helado.routes.js';
import notaRouter from './modules/notas/nota.routes.js';
import sesionesRouter from './modules/auth/sesiones.routes.js';
import usuarioRouter from './modules/usuarios/usuario.routes.js';
import ventasRouter from './modules/ventas/ventas.routes.js';

export default function crearApp(origins) {
    const app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser());
    app.use(cors({ origin: origins }));

    app.use('/api/vendedor', vendedorRouter);
    app.use('/api/helado', heladoRouter);
    app.use('/api/nota', notaRouter);
    app.use('/api/sesiones', sesionesRouter);
    app.use('/api/usuario', usuarioRouter);
    app.use('/api/ventas', ventasRouter);
    return app;
}
