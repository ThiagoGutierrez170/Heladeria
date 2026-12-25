import { isIP } from 'node:net';
import mongoose from 'mongoose';

const databases = new Map([
    ['development', 'Heladeria-dev'],
    ['test', 'Heladeria-test'],
    ['production', 'Gestion-Heladeros'],
]);

export class ConfigurationError extends Error {
    constructor(field) {
        super(`Configuración inválida: ${field}.`);
    }
}

function required(env, field) {
    if (!env[field]?.trim()) throw new ConfigurationError(field);
    return env[field];
}

function readPort(value, mode) {
    if (value === undefined && mode === 'development') return 8000;
    const port = Number(value);
    if (!/^\d+$/.test(value) || port < 1 || port > 65535) throw new ConfigurationError('PORT');
    if (mode === 'development' && port !== 8000) throw new ConfigurationError('PORT (desarrollo usa 8000)');
    return port;
}

function readOrigins(value, mode) {
    const origins = value === undefined && mode === 'development' ? 'http://localhost:5000' : value;
    try {
        return origins.split(',').map(entry => {
            const origin = entry.trim();
            const url = new URL(origin);
            const protocols = mode === 'production' ? ['https:'] : ['https:', 'http:'];
            if (!protocols.includes(url.protocol) || origin !== url.origin || origin.includes('*')) {
                throw new Error();
            }
            return origin;
        });
    } catch {
        throw new ConfigurationError('CORS_ORIGINS');
    }
}

function readMongo(env, mode) {
    const dbName = required(env, 'MONGODB_DB_NAME');
    if (dbName !== databases.get(mode)) throw new ConfigurationError('MONGODB_DB_NAME');

    const allowed = required(env, 'MONGODB_ALLOWED_HOSTS').toLowerCase().split(',').map(host => host.trim());
    const hostname = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
    if (allowed.some(host => !isIP(host) && (host.length > 253 || !hostname.test(host)))) {
        throw new ConfigurationError('MONGODB_ALLOWED_HOSTS');
    }
    const uri = required(env, 'MONGODB_URI');
    let options;
    try {
        // El constructor del driver analiza formato y opciones. La red se usa al conectar.
        options = new mongoose.mongo.MongoClient(uri).options;
    } catch {
        throw new ConfigurationError('MONGODB_URI');
    }
    // El driver asigna "test" a una URI sin base. Distinguir ese caso de un /test explícito.
    const authorityOnly = /^mongodb(?:\+srv)?:\/\/[^/?#]+\/?(?:\?|$)/.test(uri);
    const queryStart = uri.indexOf('?');
    const query = new URLSearchParams(queryStart < 0 ? '' : uri.slice(queryStart));
    if (uri.includes('#') || [...query.keys()].some(key => key.toLowerCase() === 'dbname') ||
        (options.dbName !== dbName && !(authorityOnly && options.dbName === 'test'))) {
        throw new ConfigurationError('MONGODB_URI');
    }
    if (options.srvHost && options.srvHost.split('.').length < 3) throw new ConfigurationError('MONGODB_URI');
    const hosts = options.srvHost ? [options.srvHost] : options.hosts.map(address => address.host);
    if (hosts.some(host => !host || !allowed.includes(host.toLowerCase()))) {
        throw new ConfigurationError('MONGODB_ALLOWED_HOSTS');
    }
    return { uri, dbName, srv: Boolean(options.srvHost) };
}

export function readEnvironment(env) {
    const mode = required(env, 'NODE_ENV');
    if (!databases.has(mode)) throw new ConfigurationError('NODE_ENV');
    required(env, 'JWT_SECRET');
    const port = readPort(env.PORT, mode);
    const origins = readOrigins(env.CORS_ORIGINS, mode);
    const mongo = readMongo(env, mode);
    const dnsServers = env.DEV_DNS_SERVERS?.trim()
        ? env.DEV_DNS_SERVERS.split(',').map(ip => ip.trim())
        : [];
    if (dnsServers.length && (mode !== 'development' || !mongo.srv || dnsServers.some(ip => !isIP(ip)))) {
        throw new ConfigurationError('DEV_DNS_SERVERS');
    }
    return { port, origins, mongo, dnsServers };
}
