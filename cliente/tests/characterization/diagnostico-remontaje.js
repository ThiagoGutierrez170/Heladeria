import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campos, clic, escribir, montar } from './support/dom.js';
import { completar, formularios, valores } from './support/formularios.js';

for (const caso of formularios) {
    test('RF-07 observar remontaje de ' + caso.nombre, async t => {
        const { remontar, peticiones } = await montar(t, { inicio: caso.inicio, respuestas: caso.lecturas });
        const inicial = valores();
        assert.deepEqual(inicial, caso.inicial);
        await completar(caso);
        const esperado = [...caso.borrador];
        if (caso.nombre === 'edición') {
            await clic(document.querySelector('[data-testid="AddCircleOutlineIcon"]').closest('button'));
            await escribir(campos('form input[type="number"]')[1], '4');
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
