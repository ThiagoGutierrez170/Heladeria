import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepararVendedores } from '../scripts/preparar-vendedores.js';

const id = n => String(n).padStart(24, '0');
const anterior = (n, extra = {}) => ({
    _id: { $oid: id(n) }, nombre: `Nombre ${n}`, apellido: 'Prueba', edad: 30, ci: `${n}.000`,
    contacto: 'Dato sintético', estado: true, createdAt: { $date: '2025-01-01T00:00:00Z' }, __v: 2, ...extra,
});

test('adapta un vendedor sin inventar el año de nacimiento', () => {
    const { documentos, errores, avisos } = prepararVendedores([anterior(1, { estado: false })]);
    assert.deepEqual([errores, avisos], [[], []]);
    assert.deepEqual(documentos, [{
        _id: { $oid: id(1) }, nombre: 'Nombre 1', apellido: 'Prueba', ci: '1.000', estado: false, __v: 0,
        createdAt: { $date: '2025-01-01T00:00:00Z' },
    }]);
});

test('informa datos inválidos y duplicados que impiden la carga', () => {
    const { documentos, errores } = prepararVendedores([
        anterior(1),
        anterior(1),
        anterior(2, { ci: '1.000' }),
        anterior(3, { apellido: ' ' }),
        anterior(4, { ci: 4000 }),
        anterior(5, { estado: undefined }),
        anterior(6, { anioNacimiento: 1800 }),
    ]);
    assert.equal(documentos.length, 1);
    assert.equal(errores.length, 6);
    assert.match(errores[1], /cédula repetida/);
});

test('avisa sin bloquear cédulas parecidas, nombres repetidos y campos ajenos', () => {
    const { documentos, errores, avisos } = prepararVendedores([
        anterior(1), anterior(2, { ci: '1000', nombre: 'nombre 1', apodo: 'x' }),
    ]);
    assert.deepEqual([documentos.length, errores.length, avisos.length], [2, 0, 3]);
});
