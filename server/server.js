import 'dotenv/config';
import { promises as dns } from 'node:dns';
import { once } from 'node:events';
import express from "express";
import conectDB from './config/Db.config.js';
import initAdmin from './config/initAdmin.js';
import { ConfigurationError } from './config/environment.js';
import { start } from './config/startup.js';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import vendedorRouter from './src/routes/vendedor.routes.js';
import heladoRouter from './src/routes/helado.routes.js';
import notaRouter from './src/routes/nota.routes.js';
import sesion from './src/routes/sesiones.routes.js';
import usuario from './src/routes/usuario.routes.js';

async function listen(port, origins) {
    const app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser());
    app.use(cors({ origin: origins }));

    app.use('/api/vendedor', vendedorRouter);
    app.use('/api/helado', heladoRouter);
    app.use('/api/nota', notaRouter);
    app.use('/api/sesiones', sesion);
    app.use('/api/usuario', usuario);

    await once(app.listen(port), 'listening');
    console.log(`Servidor en escucha en el puerto ${port}.`);
}

try {
    await start(process.env, { setServers: dns.setServers, connect: conectDB, initAdmin, listen });
} catch (error) {
    console.error(error instanceof ConfigurationError ? error.message : 'Error durante el arranque del servidor.');
    process.exit(1);
}
