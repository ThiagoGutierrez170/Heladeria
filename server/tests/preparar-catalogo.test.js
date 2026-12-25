import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plantillaTipos, prepararCatalogo } from '../scripts/preparar-catalogo.js';

const id = n => String(n).padStart(24, '0');
const anterior = (n, extra = {}) => ({
    _id: { $oid: id(n) }, nombre: `Producto ${n}`, imagen: 'https://ejemplo.invalid/a.png',
    costo: 1000, precioBase: 1500, precioVenta: 2000, cantidadCaja: 20, stock: -3, estado: true,
    createdAt: { $date: '2025-01-01T00:00:00Z' }, __v: 4, ...extra,
});
const clasificar = (productos, tipo = 'helados') => plantillaTipos(productos).map(f => ({ ...f, tipo }));

test('adapta un producto anterior al modelo vigente', () => {
    const productos = [anterior(1, { costo: { $numberInt: '1000' } })];
    const { documentos, errores } = prepararCatalogo(productos, clasificar(productos, 'golosinas'));
    assert.deepEqual(errores, []);
    assert.deepEqual(documentos, [{
        _id: { $oid: id(1) }, nombre: 'Producto 1', costo: 1000, precioBase: 1500, precioVenta: 2000,
        tipo: 'golosinas', estado: true, imagen: 'https://ejemplo.invalid/a.png', __v: 0,
        createdAt: { $date: '2025-01-01T00:00:00Z' },
    }]);
});

test('la plantilla no supone el tipo y sin tipo no convierte', () => {
    const productos = [anterior(1)];
    assert.equal(plantillaTipos(productos)[0].tipo, '');
    const { documentos, errores } = prepararCatalogo(productos, plantillaTipos(productos));
    assert.equal(documentos.length, 0);
    assert.match(errores[0], /falta el tipo/);
});

test('omitir excluye el producto sin error', () => {
    const productos = [anterior(1)];
    const resultado = prepararCatalogo(productos, clasificar(productos, 'omitir'));
    assert.deepEqual([resultado.documentos.length, resultado.omitidos.length, resultado.errores.length], [0, 1, 0]);
});

test('informa precios y datos inválidos sin corregirlos', () => {
    const productos = [
        anterior(1, { costo: 1600 }),
        anterior(2, { precioBase: 1500.5 }),
        anterior(3, { precioVenta: '2000' }),
        anterior(4, { estado: 'true' }),
        anterior(5, { nombre: '  ' }),
    ];
    const { documentos, errores } = prepararCatalogo(productos, clasificar(productos));
    assert.equal(documentos.length, 0);
    assert.equal(errores.length, 5);
});

test('rechaza ids repetidos y clasificaciones ajenas al export', () => {
    const productos = [anterior(1), anterior(1)];
    const filas = [...clasificar([anterior(1)]), { id: id(9), tipo: 'helados' }];
    const { errores } = prepararCatalogo(productos, filas);
    assert.match(errores[0], /repetido/);
    assert.match(errores[1], /sin producto/);
});

test('avisa imagen ausente y nombre repetido sin bloquear', () => {
    const productos = [anterior(1, { imagen: '' }), anterior(2, { nombre: 'producto 1' })];
    const { documentos, avisos, errores } = prepararCatalogo(productos, clasificar(productos));
    assert.deepEqual([documentos.length, avisos.length, errores.length], [2, 2, 0]);
    assert.equal('imagen' in documentos[0], false);
});
