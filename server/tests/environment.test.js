import test from 'node:test';
import assert from 'node:assert/strict';
import cors from 'cors';
import { ConfigurationError, readEnvironment } from '../config/environment.js';
import { start } from '../config/startup.js';

const dev = {
    NODE_ENV: 'development',
    MONGODB_DB_NAME: 'Heladeria-dev',
    MONGODB_ALLOWED_HOSTS: 'dev.example.invalid',
    MONGODB_URI: 'mongodb+srv://dev.example.invalid/',
    JWT_SECRET: 'firma-ficticia',
};
const prod = {
    ...dev, NODE_ENV: 'production', MONGODB_DB_NAME: 'Gestion-Heladeros', PORT: '65535',
    MONGODB_ALLOWED_HOSTS: 'prod.example.invalid', MONGODB_URI: 'mongodb+srv://prod.example.invalid/',
    CORS_ORIGINS: 'https://spa.example.invalid, https://segunda.example.invalid',
};
const testing = {
    ...dev, NODE_ENV: 'test', MONGODB_DB_NAME: 'Heladeria-test', PORT: '1',
    MONGODB_ALLOWED_HOSTS: 'test.example.invalid', MONGODB_URI: 'mongodb://test.example.invalid/',
    CORS_ORIGINS: 'http://localhost:5000',
};

function record(calls) {
    return {
        setServers: ips => calls.push(['dns', ips]),
        connect: mongo => calls.push(['connect', mongo.dbName]),
        initAdmin: () => calls.push(['admin']),
        listen: (port, origins) => calls.push(['listen', port, origins]),
    };
}

for (const [env, expectedPort, expectedOrigins] of [
    [dev, 8000, ['http://localhost:5000']],
    [prod, 65535, ['https://spa.example.invalid', 'https://segunda.example.invalid']],
    [testing, 1, ['http://localhost:5000']],
]) {
    test('arranque simulado en ' + env.NODE_ENV, async () => {
        const calls = [];
        await start(env, record(calls));
        assert.deepEqual(calls, [['connect', env.MONGODB_DB_NAME], ['admin'], ['listen', expectedPort, expectedOrigins]]);
    });
}

test('DNS opcional antes de conectar y reversión al omitirlo en el siguiente arranque', async () => {
    const calls = [];
    await start({ ...dev, DEV_DNS_SERVERS: '192.0.2.53, 2001:db8::53' }, record(calls));
    assert.deepEqual(calls.map(entry => entry[0]), ['dns', 'connect', 'admin', 'listen']);
    assert.deepEqual(calls[0][1], ['192.0.2.53', '2001:db8::53']);
    assert.deepEqual(readEnvironment({ ...dev, DEV_DNS_SERVERS: '' }).dnsServers, []);
});

test('URI con credenciales ficticias, authSource independiente, base explícita y varias semillas', () => {
    const uri = 'mongodb://ficticio:p%40ss@uno.example.invalid:27018,dos.example.invalid:27019/Heladeria-dev?authSource=admin&replicaSet=rs0';
    const config = readEnvironment({ ...dev, MONGODB_URI: uri, MONGODB_ALLOWED_HOSTS: 'UNO.example.invalid, dos.example.invalid' });
    assert.deepEqual(config.mongo, { uri, dbName: 'Heladeria-dev', srv: false });
    assert.equal(readEnvironment({ ...dev, MONGODB_URI: dev.MONGODB_URI + '?retryWrites=true' }).mongo.srv, true);
});

async function expectInvalid(env, field) {
    const calls = [];
    await assert.rejects(start(env, record(calls)), error =>
        error instanceof ConfigurationError && error.message.startsWith('Configuración inválida: ' + field));
    assert.deepEqual(calls, []);
}

for (const field of ['NODE_ENV', 'MONGODB_URI', 'MONGODB_DB_NAME', 'MONGODB_ALLOWED_HOSTS', 'JWT_SECRET', 'PORT', 'CORS_ORIGINS']) {
    test('campo obligatorio ausente o vacío: ' + field, async () => {
        for (const value of [undefined, '', '  ']) await expectInvalid({ ...prod, [field]: value }, field);
    });
}

for (const [field, values, base = dev] of [
    ['NODE_ENV', ['staging', 'constructor']],
    ['MONGODB_URI', [prod.MONGODB_URI + 'Heladeria', prod.MONGODB_URI + 'Heladeria-dev'], prod],
    ['MONGODB_URI', [dev.MONGODB_URI + 'Heladeria', dev.MONGODB_URI + 'test', dev.MONGODB_URI + '?dbName=test',
        'https://ficticio.invalid', 'mongodb+srv://', 'mongodb+srv://localhost/']],
    ['MONGODB_ALLOWED_HOSTS', ['otro.example.invalid', '*', 'dev.example.invalid,']],
    ['DEV_DNS_SERVERS', ['nombre.invalid', '192.0.2.53,']],
    ['DEV_DNS_SERVERS', ['192.0.2.53'], prod],
    ['DEV_DNS_SERVERS', ['192.0.2.53'], testing],
    ['PORT', ['5000', '8001']],
    ['PORT', ['0', '65536', '-1', '1.5', '8000px'], prod],
    ['CORS_ORIGINS', ['*', 'http://spa.example.invalid', 'https://spa.example.invalid/path', 'https://usuario@spa.example.invalid'], prod],
]) {
    test(field + ' inválido en ' + base.NODE_ENV + ' (' + values.length + ' casos)', async () => {
        for (const value of values) await expectInvalid({ ...base, [field]: value }, field);
    });
}

test('MONGODB_DB_NAME elige la base en cualquier ambiente y la URI debe coincidir', async () => {
    for (const env of [dev, prod, testing]) {
        for (const dbName of ['Heladeria', 'Heladeria-dev', 'Gestion-Heladeros', 'otra']) {
            const sinBase = readEnvironment({ ...env, MONGODB_DB_NAME: dbName });
            assert.equal(sinBase.mongo.dbName, dbName);
            assert.equal(readEnvironment({ ...env, MONGODB_DB_NAME: dbName, MONGODB_URI: env.MONGODB_URI + dbName }).mongo.dbName, dbName);
            await expectInvalid({ ...env, MONGODB_DB_NAME: dbName, MONGODB_URI: env.MONGODB_URI + dbName + '-distinta' }, 'MONGODB_URI');
        }
    }
});

test('una semilla ajena en una URI múltiple y DNS en URI directa detienen el arranque', async () => {
    await expectInvalid({ ...dev, MONGODB_URI: 'mongodb://dev.example.invalid,otro.example.invalid/' }, 'MONGODB_ALLOWED_HOSTS');
    await expectInvalid({ ...dev, MONGODB_URI: 'mongodb://dev.example.invalid/', DEV_DNS_SERVERS: '192.0.2.53' }, 'DEV_DNS_SERVERS');
});

test('el diagnóstico descarta valores de configuración y mensajes del analizador', () => {
    const env = { ...dev, MONGODB_URI: 'uri-con-centinela', ADMIN_PASSWORD: 'otro-centinela' };
    assert.throws(() => readEnvironment(env), { message: 'Configuración inválida: MONGODB_URI.' });
});

test('fallo de conexión impide el alta administrativa y la escucha', async () => {
    const calls = [];
    const dependencies = record(calls);
    dependencies.connect = async () => { calls.push(['connect']); throw new Error('fallo simulado'); };
    await assert.rejects(start(dev, dependencies), /fallo simulado/);
    assert.deepEqual(calls, [['connect']]);
});

test('CORS conserva consumidores sin Origin y admite preflight de la SPA con Authorization', () => {
    const middleware = cors({ origin: readEnvironment(prod).origins });
    function request(method, origin) {
        const headers = new Map();
        const res = {
            setHeader: (key, value) => headers.set(key, value),
            getHeader: key => headers.get(key),
            end() { this.ended = true; },
        };
        const req = { method, headers: { origin, 'access-control-request-headers': 'Authorization,Content-Type' } };
        let continued = false;
        middleware(req, res, () => { continued = true; });
        return { headers, res, continued };
    }
    const allowed = request('OPTIONS', 'https://spa.example.invalid');
    assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'https://spa.example.invalid');
    assert.equal(allowed.headers.get('Access-Control-Allow-Headers'), 'Authorization,Content-Type');
    assert.equal(allowed.res.statusCode, 204);
    assert.ok(allowed.res.ended);
    assert.equal(request('GET', 'https://ajeno.example.invalid').headers.has('Access-Control-Allow-Origin'), false);
    assert.ok(request('GET', undefined).continued);
});
