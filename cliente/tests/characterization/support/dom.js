import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { Socket } from 'node:net';
import { join } from 'node:path';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';

const require = createRequire(import.meta.url);
let App, api, createRoot, MemoryRouter, useLocation;
let dom, temporal;
let alertaDestruida;
const anteriores = new Map();

before(async () => {
    dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
        url: 'https://fixture.invalid/', pretendToBeVisual: true,
    });
    for (const key of ['window', 'document', 'navigator', 'localStorage', 'HTMLElement',
        'Image', 'HTMLInputElement', 'HTMLVideoElement', 'HTMLAudioElement', 'Element', 'Node',
        'DOMParser', 'MutationObserver', 'DocumentFragment', 'getComputedStyle',
        'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT']) {
        anteriores.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
        Object.defineProperty(globalThis, key, {
            configurable: true, value: key === 'IS_REACT_ACT_ENVIRONMENT' || dom.window[key],
        });
    }
    window.scrollTo = () => {};
    const cliente = fileURLToPath(new URL('../../../', import.meta.url));
    temporal = await mkdtemp(join(cliente, 'tests', 'dom-b02-'));
    const archivo = join(temporal, 'app.cjs');
    await build({
        absWorkingDir: cliente,
        stdin: { contents: "export {default as App} from './src/App.jsx'; export {default as api} from './src/utils/api.js';", resolveDir: cliente },
        outfile: archivo, bundle: true, platform: 'node', packages: 'external', jsx: 'automatic',
        define: { 'import.meta.env.PROD': 'false', 'import.meta.env.VITE_API_URL': 'undefined' },
        plugins: [{
            name: 'estilos-sin-layout',
            setup(plugin) {
                plugin.onResolve({ filter: /\.css$/ }, args => ({ path: args.path, namespace: 'css' }));
                plugin.onLoad({ filter: /.*/, namespace: 'css' }, () => ({ contents: '', loader: 'js' }));
                plugin.onResolve({ filter: /^@mui\/icons-material$/ }, () => ({ path: 'iconos', namespace: 'iconos' }));
                plugin.onLoad({ filter: /.*/, namespace: 'iconos' }, () => ({
                    contents: ['AddCircleOutline', 'RemoveCircleOutline', 'Save', 'Delete', 'Edit']
                        .map(icon => "export {default as " + icon + "} from '@mui/icons-material/" + icon + "'").join('\n'),
                    resolveDir: cliente,
                }));
                // Los submódulos CommonJS de MUI publican el componente en exports.default.
                plugin.onResolve({ filter: /^@mui\/(icons-material|material)\/[A-Z][\w-]*$/ }, args =>
                    ({ path: args.path, namespace: 'mui-default' }));
                plugin.onResolve({ filter: /^react-material-ui-carousel$/ }, args =>
                    ({ path: args.path, namespace: 'mui-default' }));
                plugin.onLoad({ filter: /.*/, namespace: 'mui-default' }, args => ({
                    contents: 'export default require(' + JSON.stringify(require.resolve(args.path)) + ').default',
                    resolveDir: cliente,
                }));
                plugin.onResolve({ filter: /.*/, namespace: 'mui-default' }, args =>
                    ({ path: args.path, external: true }));
            },
        }],
    });
    ({ createRoot } = require('react-dom/client'));
    ({ MemoryRouter, useLocation } = require('react-router-dom'));
    ({ App, api } = require(archivo));
    const Swal = require('sweetalert2');
    Swal.on('willOpen', () => {
        alertaDestruida = new Promise(resolve => Swal.once('didDestroy', resolve));
    });
});

after(async () => {
    dom?.window.close();
    for (const [key, anterior] of anteriores) {
        if (anterior) Object.defineProperty(globalThis, key, anterior);
        else delete globalThis[key];
    }
    if (temporal) await rm(temporal, { recursive: true, force: true });
});

function Ubicacion() {
    return React.createElement('output', { id: 'ruta-observada' }, useLocation().pathname);
}

export const ruta = () => document.querySelector('#ruta-observada').textContent;
export const campos = selector => Array.from(document.querySelectorAll(selector));
export function boton(texto) {
    const elemento = campos('button').find(b => b.textContent.trim() === texto);
    assert.ok(elemento, 'Botón ' + texto);
    return elemento;
}
export const clic = elemento => act(async () => elemento.click());
export async function escribir(input, valor) {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, valor);
        input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
}
export async function elegir(indice, valor) {
    const combo = campos('[role="combobox"]')[indice];
    await act(async () => combo.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0 })));
    const opcion = campos('[role="option"]').find(n => n.dataset.value === valor);
    assert.ok(opcion, 'Opción ' + valor);
    await clic(opcion);
}

export function tokenPrueba(exp = Math.floor(Date.now() / 1000) + 604800) {
    return 'prueba.' + Buffer.from(JSON.stringify({ id: "prueba", exp })).toString('base64url') + '.firma';
}

export async function montar(t, { inicio, rol = 'usuario', token = true, respuestas = {} }) {
    const peticiones = [], sesiones = [], inesperadas = [];
    function bloquear(destino) {
        inesperadas.push(destino);
        throw Error('Transporte inesperado ' + destino);
    }
    t.mock.method(Socket.prototype, 'connect', () => bloquear('socket'));
    t.mock.method(globalThis, 'fetch', () => bloquear('fetch'));
    t.mock.method(window.XMLHttpRequest.prototype, 'send', () => bloquear('XHR'));
    const original = api.defaults.adapter;
    api.defaults.adapter = async config => {
        const metodo = config.method.toUpperCase();
        const clave = metodo + ' ' + config.url;
        const registro = { clave, cuerpo: config.data && JSON.parse(config.data), bearer: config.headers.get('Authorization') };
        if (clave.includes(' /sesiones/')) sesiones.push(registro);
        else peticiones.push(registro);
        if (clave === 'GET /sesiones/verificar-sesion' && !Object.hasOwn(respuestas, clave)) {
            return { status: 200, config, headers: {}, data: { usuario: { id: 'prueba', rol } } };
        }
        if (!Object.hasOwn(respuestas, clave)) return bloquear(clave);
        const respuesta = respuestas[clave];
        if (respuesta instanceof Error) throw Object.assign(respuesta, { config });
        return { status: 200, config, headers: {}, data: structuredClone(respuesta) };
    };
    localStorage.clear();
    window.sessionStorage.clear();
    if (token) localStorage.setItem('token', typeof token === 'string' ? token : tokenPrueba());
    localStorage.setItem('rol', 'administrador'); // Simula un rol residual previo a la migración.
    const contenedor = document.createElement('div');
    document.body.append(contenedor);
    const root = createRoot(contenedor);
    let montaje = 0;
    const remontar = () => act(async () => {
        root.render(React.createElement(MemoryRouter, { initialEntries: [inicio], key: ++montaje,
            future: { v7_startTransition: true, v7_relativeSplatPath: true } },
            React.createElement(Ubicacion), React.createElement(App)));
    });
    t.after(async () => {
        await act(async () => root.unmount());
        // jsdom no ejecuta la animación CSS. SweetAlert necesita su fin para
        // retirar el diálogo y terminar la restauración asíncrona del foco.
        document.querySelector('.swal2-popup.swal2-hide')?.dispatchEvent(new window.Event('animationend'));
        await alertaDestruida;
        contenedor.remove();
        api.defaults.adapter = original;
        localStorage.clear();
        assert.deepEqual(inesperadas, []);
    });
    await remontar();
    return { peticiones, sesiones, remontar, api };
}

export const imagenPng = require('html-to-image');
