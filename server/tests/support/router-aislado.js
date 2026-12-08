import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { Server, Socket } from 'node:net';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export function aislarPersistencia(t) {
    const inesperadas = [];
    function bloquear(operacion) {
        inesperadas.push(operacion);
        throw new Error('Operación inesperada durante la prueba: ' + operacion);
    }

    for (const [objeto, metodo] of [
        [mongoose.Connection.prototype, 'openUri'],
        [Socket.prototype, 'connect'],
        [Server.prototype, 'listen'],
    ]) {
        t.mock.method(objeto, metodo, () => bloquear(metodo));
    }

    // Las operaciones de persistencia permitidas se sustituyen en la colección del modelo.
    // Cualquier otra llamada a una colección real se detiene antes del driver.
    const vigilarColeccion = evento => bloquear(evento.collectionName + '.' + evento.method);
    const conexion = mongoose.connection;
    conexion.on('operation-start', vigilarColeccion);
    t.after(() => {
        conexion.off('operation-start', vigilarColeccion);
        assert.deepEqual(inesperadas, []);
        assert.equal(conexion.readyState, 0);
    });

    for (const opcion of ['bufferCommands', 'autoCreate', 'autoIndex']) {
        const existia = Object.hasOwn(mongoose.options, opcion);
        const anterior = mongoose.get(opcion);
        mongoose.set(opcion, false);
        t.after(() => {
            if (existia) mongoose.set(opcion, anterior);
            else delete mongoose.options[opcion];
        });
    }
}

export function solicitar(router, method, url, { body = {}, headers = {} } = {}) {
    return new Promise((resolve, reject) => {
        const req = {
            method, url, body, headers,
            query: Object.fromEntries(new URLSearchParams(url.split('?')[1])),
            header(nombre) { return this.headers[nombre.toLowerCase()]; },
        };
        const res = {
            statusCode: 200,
            status(codigo) {
                this.statusCode = codigo;
                return this;
            },
            json(documento) {
                resolve({ codigo: this.statusCode, datos: JSON.parse(JSON.stringify(documento)) });
            },
        };
        router.handle(req, res, error => reject(error ?? new Error('Ruta de prueba no encontrada')));
    });
}

export function firmaEfimera(t) {
    const firma = randomBytes(32).toString('hex');
    t.mock.property(process, 'env', { JWT_SECRET: firma });
    return firma;
}

export function comoAdministrador(t) {
    const token = jwt.sign({ id: '0000000000000000000000ad', rol: 'administrador' }, firmaEfimera(t));
    const headers = { authorization: 'Bearer ' + token };
    return (router, method, url, body) => solicitar(router, method, url, { body, headers });
}
