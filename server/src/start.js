// Arranque: configuración, conexión, cuenta administrativa y escucha, en ese orden.
import { promises as dns } from 'node:dns';
import { once } from 'node:events';
import conectDB from '../config/Db.config.js';
import initAdmin from '../config/initAdmin.js';
import { ConfigurationError } from '../config/environment.js';
import { start } from '../config/startup.js';
import crearApp from './app.js';

async function listen(port, origins) {
    await once(crearApp(origins).listen(port), 'listening');
    console.log(`Servidor en escucha en el puerto ${port}.`);
}

export default async function arrancar(env) {
    try {
        await start(env, { setServers: dns.setServers, connect: conectDB, initAdmin, listen });
    } catch (error) {
        console.error(error instanceof ConfigurationError ? error.message : 'Error durante el arranque del servidor.');
        process.exit(1);
    }
}
