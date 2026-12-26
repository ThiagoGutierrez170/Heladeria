import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import config from '../vite.config.js';
import { apiBaseUrl } from '../src/utils/apiBaseUrl.js';

test('Vite anuncia 5000 y reenvía /api al puerto local 8000', () => {
  assert.equal(config.server.port, 5000);
  assert.equal(config.server.strictPort, true);
  assert.equal(config.server.proxy['/api'].target, 'http://localhost:8000');
});

test('Axios compone login, ambos detalles y factura con un solo prefijo', () => {
  const origin = 'https://api.example.invalid';
  const routes = ['/sesiones/login', '/nota/finalizadas/1/detalle', '/nota/finalizadas/1/detalle-supervisor', '/nota/finalizadas/1/factura'];
  for (const value of [undefined, '', origin, origin + '/', origin + '/api', origin + '/api/']) {
    const api = axios.create({ baseURL: apiBaseUrl(value, true) });
    for (const route of routes) assert.equal(api.getUri({ url: route }), (value ? origin : '') + '/api' + route);
  }
  assert.equal(apiBaseUrl('http://localhost:8000', false), 'http://localhost:8000/api');
});

test('normaliza el host y los puertos estándar sin duplicar /api', () => {
  const expected = 'https://api.example.invalid/api';
  for (const value of ['https://API.example.invalid', 'https://api.example.invalid:443/',
    'https://API.EXAMPLE.INVALID:443/api', 'https://API.example.invalid:443/api/']) {
    assert.equal(apiBaseUrl(value, true), expected);
  }
  assert.equal(apiBaseUrl('http://LOCALHOST:80/api/', false), 'http://localhost/api');
  assert.equal(apiBaseUrl('https://API.example.invalid:8443/', true), 'https://api.example.invalid:8443/api');
});

test('exige HTTPS para un origen productivo separado', () => {
  assert.throws(() => apiBaseUrl('http://API.example.invalid:80/api', true), /VITE_API_URL/);
});

test('rechaza protocolo, credenciales, query, fragmento y ruta no reconocidos', () => {
  const origin = 'https://API.example.invalid:443';
  const invalid = [' ', '//api.invalid', 'ftp://incorrecto.invalid', 'https://u@api.invalid',
    'https://u:clave-ficticia@api.invalid', 'https://@api.invalid', 'https://api.invalid:65536',
    ...['?x=1', '#x', '/api?', '/api#', '/api/api', '/API', '/otra/../api', '/./api', '\\api'].map(path => origin + path)];
  for (const value of invalid) {
    for (const production of [false, true]) {
      assert.throws(() => apiBaseUrl(value, production), /VITE_API_URL/);
    }
  }
});
