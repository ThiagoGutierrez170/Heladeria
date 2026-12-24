// B06 · la aplicación compuesta: importarla no tiene efectos y conserva montaje, middlewares y errores.
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { request } from 'node:http';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { aislarPersistencia } from '../support/router-aislado.js';

test('B06 · importar y crear la aplicación o el arranque no conecta, no escucha ni crea cuentas', async t => {
    aislarPersistencia(t); // Falla ante conexión, escucha o cualquier operación de colección.
    const salida = t.mock.method(process, 'exit', () => { throw new Error('salida inesperada'); });
    const { default: crearApp } = await import('../../src/app.js');
    const { default: arrancar } = await import('../../src/start.js');
    assert.equal(typeof crearApp(['http://localhost:5000']), 'function');
    assert.equal(typeof arrancar, 'function');
    assert.equal(salida.mock.callCount(), 0);
    assert.equal(mongoose.connection.readyState, 0);
});

// Escucha solo en 127.0.0.1. Ninguna petición llega a la base: se rechazan antes.
test('B06 · rutas montadas, CORS y errores de entrada por HTTP local', async t => {
    const { default: crearApp } = await import('../../src/app.js');
    const servidor = crearApp(['http://localhost:5000']).listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    t.after(() => servidor.close());

    function pedir(method, path, headers = {}, body) {
        return new Promise((resolve, reject) => {
            const peticion = request({ host: '127.0.0.1', port: servidor.address().port, method, path, headers }, res => {
                let texto = '';
                res.on('data', parte => { texto += parte; });
                res.on('end', () => resolve({ codigo: res.statusCode, cabeceras: res.headers, texto }));
            });
            peticion.on('error', reject);
            peticion.end(body);
        });
    }

    for (const ruta of ['/api/vendedor', '/api/helado', '/api/nota/activas', '/api/usuario/lista', '/api/sesiones/verificar-sesion']) {
        const respuesta = await pedir('GET', ruta, { origin: 'http://localhost:5000' });
        assert.equal(respuesta.codigo, 401, ruta);
        assert.deepEqual(JSON.parse(respuesta.texto), { error: 'Sesión inválida o expirada' });
        assert.equal(respuesta.cabeceras['access-control-allow-origin'], 'http://localhost:5000');
    }
    assert.equal((await pedir('GET', '/api/ausente')).codigo, 404);
    assert.equal((await pedir('OPTIONS', '/api/nota/activas', { origin: 'http://localhost:5000' })).codigo, 204);

    const json = { 'content-type': 'application/json' };
    const login = await pedir('POST', '/api/sesiones/login', json, '{}');
    assert.equal(login.codigo, 401);
    assert.deepEqual(JSON.parse(login.texto), { error: 'Credenciales inválidas' });

    // Defecto heredado: un JSON mal formado lo responde Express en HTML, sin manejador propio.
    const roto = await pedir('POST', '/api/sesiones/login', json, '{');
    assert.equal(roto.codigo, 400);
    assert.match(roto.cabeceras['content-type'], /^text\/html/);
});

// Conexión y escucha sustituidas: recorre el arranque real sin red ni base.
test('B06 · el arranque conecta, prepara la cuenta administrativa y después escucha', async t => {
    const { default: express } = await import('express');
    const { default: arrancar } = await import('../../src/start.js');
    const pasos = [];
    t.mock.property(process, 'env', {}); // Sin datos administrativos: no consulta cuentas.
    t.mock.method(console, 'error', texto => pasos.push(['error', texto]));
    t.mock.method(console, 'log', () => {});
    t.mock.method(process, 'exit', codigo => pasos.push(['exit', codigo]));
    t.mock.method(mongoose, 'connect', async (uri, opciones) => pasos.push(['connect', opciones.dbName]));
    t.mock.method(express.application, 'listen', puerto => {
        pasos.push(['listen', puerto]);
        const servidor = new EventEmitter();
        process.nextTick(() => servidor.emit('listening'));
        return servidor;
    });
    await arrancar({
        NODE_ENV: 'test', PORT: '4000', JWT_SECRET: 'firma-ficticia', CORS_ORIGINS: 'http://localhost:5000',
        MONGODB_DB_NAME: 'Heladeria-test', MONGODB_ALLOWED_HOSTS: 'test.example.invalid',
        MONGODB_URI: 'mongodb://test.example.invalid/',
    });
    assert.deepEqual(pasos, [['connect', 'Heladeria-test'],
        ['error', 'Faltan datos del administrador en las variables de entorno.'], ['listen', 4000]]);

    pasos.length = 0;
    await arrancar({});
    assert.deepEqual(pasos, [['error', 'Configuración inválida: NODE_ENV.'], ['exit', 1]]);
});
