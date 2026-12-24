import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escribir, montar } from './support/dom.js';
import { activa, completar, formularios, nota, valores } from './support/formularios.js';

// Solo para la edición: una recarga confirmada de 2 que el borrador corrige.
const conRecarga = { ...nota, recargas: [{ _id: 'A', fecha: '2026-01-15T12:00:00.000Z',
    productos: [{ helado_id: 'H', cantidad: 2 }] }] };

for (const caso of formularios) {
    test('RF-07 observar remontaje de ' + caso.nombre, async t => {
        const edicion = caso.nombre === 'edición';
        const respuestas = edicion ? { ...caso.lecturas, ['GET ' + activa + '?vista=edicion']: conRecarga } : caso.lecturas;
        const { remontar, peticiones } = await montar(t, { inicio: caso.inicio, respuestas });
        const inicial = valores();
        assert.deepEqual(inicial, edicion ? [...caso.inicial, '2'] : caso.inicial);
        await completar(caso);
        const esperado = [...caso.borrador];
        if (edicion) {
            await escribir(document.querySelector('[aria-label="Recarga 1, Crema sintética"]'), '4');
            esperado.push('4');
        }
        const borrador = valores();
        assert.deepEqual(borrador, esperado);
        await remontar();
        const observado = valores();
        assert.deepEqual(peticiones.map(p => p.clave).sort(), [...Object.keys(caso.lecturas), ...Object.keys(caso.lecturas)].sort());
        t.diagnostic(JSON.stringify({ inicial, borrador, trasRemontaje: observado }));
    });
}
