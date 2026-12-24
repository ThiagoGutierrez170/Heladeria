// B05 · validación de precios en los formularios de producto.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act } from 'react';
import { esImporte, formatearPrecio, validarPrecios } from '../../src/utils/precios.js';
import { campos, clic, escribir, montar, ruta } from './support/dom.js';

const producto = { _id: 'H', nombre: 'Crema', imagen: '/fixture.png', tipo: 'helados', estado: true,
    costo: 2, precioBase: 3, precioVenta: 5 };
const casos = [
    { nombre: 'alta', inicio: '/agregar-helado', escritura: 'POST /helado', lecturas: {} },
    { nombre: 'edición', inicio: '/editar-helado/H', escritura: 'PUT /helado/H', lecturas: { 'GET /helado/H': producto } },
];
const input = nombre => document.querySelector('[name="' + nombre + '"]');
const escribirPrecios = async valores => {
    for (const [i, campo] of ['costo', 'precioBase', 'precioVenta'].entries()) await escribir(input(campo), valores[i]);
};
const enviar = () => clic(document.querySelector('button[type="submit"]'));

for (const caso of casos) {
    test('B05 · ' + caso.nombre + ' avisa en español y solo envía precios válidos como números', async t => {
        const { peticiones } = await montar(t, { inicio: caso.inicio, respuestas: {
            ...caso.lecturas, [caso.escritura]: {}, 'GET /helado/': [],
        } });
        await escribir(input('nombre'), 'Crema');
        await escribir(input('imagen'), '/fixture.png');
        for (const [valores, mensaje] of [
            [['', '3', '5'], /Ingrese el costo \(puede ser 0\)/],
            [['4', '3', '5'], /El precio base no puede ser menor que el costo/],
            [['2', '6', '5'], /El precio de venta no puede ser menor que el precio base/],
        ]) {
            await escribirPrecios(valores);
            await enviar();
            assert.match(document.body.textContent, mensaje);
        }
        assert.ok(!peticiones.some(p => p.clave === caso.escritura));
        assert.equal(ruta(), caso.inicio);

        await escribirPrecios(['0', '3', '3']);
        await enviar();
        const { cuerpo } = peticiones.find(p => p.clave === caso.escritura);
        assert.deepEqual([cuerpo.costo, cuerpo.precioBase, cuerpo.precioVenta], [0, 3, 3]);
        assert.ok(campos('.swal2-popup').length);
        await clic(document.querySelector('.swal2-confirm'));
    });
}

// Reproduce lo que hace el navegador: cambia el valor, mueve el cursor y avisa el tipo de edición.
async function editar(campo, valor, cursor, inputType, data) {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, valor);
        campo.setSelectionRange(cursor, cursor);
        campo.dispatchEvent(new window.InputEvent('input', { bubbles: true, inputType, data }));
    });
}
const teclear = async (campo, texto) => {
    for (const letra of texto) {
        const [a, b] = [campo.selectionStart, campo.selectionEnd];
        await editar(campo, campo.value.slice(0, a) + letra + campo.value.slice(b), a + 1, 'insertText', letra);
    }
};
const retroceso = campo => {
    const i = campo.selectionStart;
    return editar(campo, campo.value.slice(0, i - 1) + campo.value.slice(i), i - 1, 'deleteContentBackward', null);
};
const suprimir = campo => {
    const i = campo.selectionStart;
    return editar(campo, campo.value.slice(0, i) + campo.value.slice(i + 1), i, 'deleteContentForward', null);
};
async function pegar(campo, texto, inicio = 0, fin = campo.value.length) {
    campo.setSelectionRange(inicio, fin);
    const evento = new window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(evento, 'clipboardData', { value: { getData: () => texto } });
    await act(async () => campo.dispatchEvent(evento));
}
const estado = campo => [campo.value, campo.selectionStart];

test('B05 · el campo separa miles al teclear, borrar y pegar sin perder el cursor', async t => {
    await montar(t, { inicio: '/agregar-helado' });
    const campo = input('costo');
    assert.equal(campo.getAttribute('inputmode'), 'numeric');
    for (const [texto, esperado] of [['1', '1'], ['0', '10'], ['0', '100'], ['0', '1.000'], ['0', '10.000']]) {
        await teclear(campo, texto);
        assert.deepEqual(estado(campo), [esperado, esperado.length]);
    }
    // Insertar y borrar en medio conserva la posición respecto de los dígitos.
    campo.setSelectionRange(1, 1);
    await teclear(campo, '5');
    assert.deepEqual(estado(campo), ['150.000', 2]);
    await retroceso(campo);
    assert.deepEqual(estado(campo), ['10.000', 1]);
    // Retroceso y suprimir junto a un punto borran el dígito contiguo.
    campo.setSelectionRange(3, 3);
    await retroceso(campo);
    assert.deepEqual(estado(campo), ['1.000', 1]);
    campo.setSelectionRange(1, 1);
    await suprimir(campo);
    assert.deepEqual(estado(campo), ['100', 1]);

    // Un punto, coma, signo o letra tecleados se rechazan: 1.5 nunca pasa a ser 15.
    campo.setSelectionRange(1, 1);
    for (const letra of ['.', ',', '-', 'e', ' ']) {
        await teclear(campo, letra);
        assert.deepEqual(estado(campo), ['100', 1], letra);
        assert.match(document.body.textContent, /Use solo números enteros/);
    }
    await teclear(campo, '2');
    assert.equal(campo.value, '1.200');
    assert.doesNotMatch(document.body.textContent, /Use solo números enteros/);

    for (const [texto, esperado] of [['1500000', '1.500.000'], [' 15.000 ', '15.000'], ['1.000', '1.000'], ['0', '0']]) {
        await pegar(campo, texto);
        assert.deepEqual(estado(campo), [esperado, esperado.length], texto);
    }
    await pegar(campo, '2.500');
    for (const texto of ['1,5', '1.5', '1,000', '10.00', '0.500', '-5', 'Gs 100', '1 000', '1e3', '']) {
        await pegar(campo, texto);
        assert.equal(campo.value, '2.500', texto);
        assert.match(document.body.textContent, /Use solo números enteros/);
    }
    await pegar(campo, '7', 1, 1);
    assert.deepEqual(estado(campo), ['27.500', 2]);
    // Vacío es distinto de cero.
    await editar(campo, '', 0, 'deleteContentBackward', null);
    assert.equal(campo.value, '');
    await teclear(campo, '0');
    assert.equal(campo.value, '0');
    await teclear(campo, '7');
    assert.equal(campo.value, '7');
});

test('B05 · la edición muestra miles y envía enteros sin formato', async t => {
    const { peticiones } = await montar(t, { inicio: '/editar-helado/H', respuestas: {
        'GET /helado/H': { ...producto, costo: 0, precioBase: 15000, precioVenta: 1500000 },
        'PUT /helado/H': {}, 'GET /helado/': [],
    } });
    const precios = () => ['costo', 'precioBase', 'precioVenta'].map(n => input(n).value);
    assert.deepEqual(precios(), ['0', '15.000', '1.500.000']);
    input('precioVenta').setSelectionRange(9, 9);
    await retroceso(input('precioVenta'));
    assert.equal(input('precioVenta').value, '150.000');
    await enviar();
    const { cuerpo } = peticiones.find(p => p.clave === 'PUT /helado/H');
    assert.deepEqual([cuerpo.costo, cuerpo.precioBase, cuerpo.precioVenta], [0, 15000, 150000]);
    await clic(document.querySelector('.swal2-confirm'));
});

test('B05 · validación de guaraníes enteros y límite seguro', () => {
    const maximo = formatearPrecio(Number.MAX_SAFE_INTEGER);
    assert.equal(maximo, '9.007.199.254.740.991');
    assert.deepEqual(validarPrecios({ costo: '0', precioBase: maximo, precioVenta: maximo }),
        { errores: {}, precios: { costo: 0, precioBase: Number.MAX_SAFE_INTEGER, precioVenta: Number.MAX_SAFE_INTEGER } });
    for (const [texto, mensaje] of [['', /puede ser 0/], ['1,5', /sin decimales/], ['2.5', /sin decimales/],
        ['-1', /sin decimales/], ['Infinity', /sin decimales/], ['9007199254740992', /máximo/]]) {
        const { errores, precios } = validarPrecios({ costo: texto, precioBase: '3', precioVenta: '5' });
        assert.match(errores.costo, mensaje, texto);
        assert.equal(precios.costo, undefined);
    }
    assert.equal(esImporte('15.000'), true);
    assert.equal(formatearPrecio(2.5), '2.5');
});
