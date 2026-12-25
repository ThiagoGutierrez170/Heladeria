import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act } from 'react';
import { clic, escribir, montar } from './support/dom.js';
import { formularios } from './support/formularios.js';

const [apertura, , recarga, cierre] = formularios;
const texto = () => document.body.textContent;
const cantidad = () => document.querySelector('form input[type="number"]');
const enviar = () => document.querySelector('button[type="submit"]');
const forzarEnvio = () => act(async () => {
    document.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
});

test('B11 · la apertura valida al intentar enviar y no envía nada', async t => {
    const { peticiones } = await montar(t, { inicio: apertura.inicio, respuestas: apertura.lecturas });
    assert.doesNotMatch(texto(), /Seleccione un vendedor|Seleccione una playa/);
    assert.equal(enviar().disabled, false);
    const antes = peticiones.length;
    await clic(enviar());
    assert.match(texto(), /Seleccione un vendedor/);
    assert.match(texto(), /Seleccione una playa/);
    assert.match(texto(), /Agregue cantidades para al menos un producto/);
    assert.equal(peticiones.length, antes);

    await clic(document.querySelector('form button[value="Evento"]'));
    assert.doesNotMatch(texto(), /Seleccione una playa/);
});

test('B11 · los botones suman y restan sin bajar de cero', async t => {
    await montar(t, { inicio: apertura.inicio, respuestas: apertura.lecturas });
    const mas = () => document.querySelector('button[aria-label="Agregar una unidad: Crema sintética"]');
    const menos = () => document.querySelector('button[aria-label="Quitar una unidad: Crema sintética"]');
    assert.equal(menos().disabled, true);
    await clic(mas());
    await clic(mas());
    assert.equal(cantidad().value, '2');
    await clic(menos());
    assert.equal(cantidad().value, '1');
    assert.match(texto(), /1 producto · 1 unidad/);
});

test('B11 · la recarga muestra la entrega anterior y la nueva', async t => {
    await montar(t, { inicio: recarga.inicio, respuestas: recarga.lecturas });
    assert.match(texto(), /Entregadas: 7/);
    assert.doesNotMatch(texto(), /→/);
    await escribir(cantidad(), '3');
    assert.match(texto(), /Entregadas: 7 → 10/);
    assert.match(texto(), /Se agregan: 3 unidades/);
});

test('B11 · el cierre calcula vendidas y bloquea devoluciones excesivas', async t => {
    const { peticiones } = await montar(t, { inicio: cierre.inicio, respuestas: cierre.lecturas });
    await escribir(cantidad(), '2');
    assert.match(texto(), /Vendidas: 8 · Devueltas: 2/);
    const antes = peticiones.length;
    for (const invalida of ['11', '-1', '1.5']) {
        await escribir(cantidad(), invalida);
        assert.match(texto(), /Revisá las devoluciones marcadas/, invalida);
        assert.equal(enviar().disabled, true);
        await forzarEnvio();
        assert.equal(peticiones.length, antes);
    }
    await escribir(cantidad(), '10');
    assert.equal(enviar().disabled, false);
    assert.match(texto(), /Vendidas: 0 · Devueltas: 10/);
});
