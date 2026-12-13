import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { Socket } from 'node:net';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// Cubre la selección inicial del registro por App. La navegación por efectos y los
// eventos de usuario requieren el ensayo DOM de T19/T21.
test('App oculta ambos registros hasta verificar la sesión con el servidor', async t => {
    const cliente = fileURLToPath(new URL('../../', import.meta.url));
    const temporal = await mkdtemp(join(cliente, 'tests', 'render-b02-'));
    t.after(() => rm(temporal, { recursive: true, force: true }));
    const archivo = join(temporal, 'app.cjs');
    await build({
        absWorkingDir: cliente,
        stdin: {
            contents: "export { default as App } from './src/App.jsx'; export { default as api } from './src/utils/api.js';",
            resolveDir: cliente,
        },
        outfile: archivo,
        bundle: true,
        platform: 'node',
        packages: 'external',
        jsx: 'automatic',
        define: { 'import.meta.env.PROD': 'false', 'import.meta.env.VITE_API_URL': 'undefined' },
        plugins: [{
            name: 'omitir-estilos-en-render-de-texto',
            setup(plugin) {
                plugin.onResolve({ filter: /\.css$/ }, args => ({ path: args.path, namespace: 'css' }));
                plugin.onLoad({ filter: /.*/, namespace: 'css' }, () => ({ contents: '', loader: 'js' }));
            },
        }],
    });
    const inesperadas = [];
    const bloquear = () => {
        inesperadas.push('transporte');
        throw new Error('Transporte inesperado durante el render');
    };
    t.mock.method(Socket.prototype, 'connect', bloquear);
    t.mock.method(globalThis, 'fetch', bloquear);
    const require = createRequire(import.meta.url);
    const { App, api } = require(archivo);
    const adaptador = api.defaults.adapter;
    api.defaults.adapter = bloquear;
    t.after(() => {
        api.defaults.adapter = adaptador;
        assert.deepEqual(inesperadas, []);
    });
    t.after(() => { delete require.cache[archivo]; });
    const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const sesion = new Map([['token', 'sesion-sintetica']]);
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true, value: { getItem: clave => sesion.get(clave) ?? null },
    });
    t.after(() => {
        if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior);
        else delete globalThis.localStorage;
    });
    const render = ruta => renderToStaticMarkup(
        React.createElement(MemoryRouter, { initialEntries: [ruta] }, React.createElement(App)),
    );
    for (const [rol, ruta, titulo] of [
        ['administrador', '/registro-finalizados', 'Registro de Notas Finalizadas'],
        ['usuario', '/registro-finalizados', 'Registro de Notas Finalizadas'],
        ['supervisor', '/S-registro-finalizados', 'Control de Ventas (Supervisores)'],
    ]) {
        sesion.set('rol', rol);
        const inicial = render(ruta);
        assert.ok(inicial.includes('Verificando sesión'), rol);
        assert.ok(!inicial.includes(titulo));
    }
    // Sesión ausente con un rol residual. La redirección posterior depende de useEffect.
    sesion.delete('token');
    assert.ok(!render('/S-registro-finalizados').includes('Control de Ventas (Supervisores)'));
});
