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

export function solicitar(router, method, url, { body = {}, headers = {}, ip = '127.0.0.1' } = {}) {
    return new Promise((resolve, reject) => {
        const req = {
            method, url, body, headers, ip,
            query: Object.fromEntries(new URLSearchParams(url.split('?')[1])),
            header(nombre) { return this.headers[nombre.toLowerCase()]; },
        };
        const res = {
            statusCode: 200,
            set() { return this; },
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

export async function comoRol(t, rol, { vencida = false } = {}) {
    const { default: Usuario } = await import('../../src/modules/usuarios/usuario.models.js');
    const { default: Sesion } = await import('../../src/modules/auth/sesion.models.js');
    const cuenta = new Usuario({ rol });
    const sesion = new Sesion({ usuario: cuenta._id, vence: new Date(Date.now() + 60000) });
    t.mock.method(Usuario.collection, 'findOne', async filtro =>
        cuenta._id.equals(filtro._id) ? cuenta.toObject() : null);
    t.mock.method(Sesion.collection, 'findOne', async filtro =>
        sesion._id.equals(filtro._id) && cuenta._id.equals(filtro.usuario) ? sesion.toObject() : null);
    // El rol declarado por el cliente nunca sustituye al rol persistido.
    const token = jwt.sign({ id: String(cuenta._id), jti: String(sesion._id), rol: 'administrador' },
        firmaEfimera(t), { expiresIn: vencida ? -1 : 60 });
    const headers = { authorization: 'Bearer ' + token };
    return (router, method, url, body) => solicitar(router, method, url, { body, headers });
}
