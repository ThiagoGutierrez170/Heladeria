import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aislarPersistencia, comoRol, solicitar } from '../support/router-aislado.js';

const detalle = '/000000000000000000000061';
const crud = [['GET', '/'], ['GET', detalle], ['POST', '/'], ['PUT', detalle], ['DELETE', detalle]];

for (const actor of ['sin sesión', 'sesión vencida', 'supervisor', 'usuario']) {
    test('D02 · operaciones denegadas para ' + actor, async t => {
        aislarPersistencia(t);
        const { default: cuentas } = await import('../../src/routes/usuario.routes.js');
        const { default: productos } = await import('../../src/routes/helado.routes.js');
        const { default: vendedores } = await import('../../src/routes/vendedor.routes.js');
        const body = { rol: 'administrador', cantidadCajas: 3 };
        const vencida = actor === 'sesión vencida';
        const pedir = actor === 'sin sesión'
            ? (router, metodo, ruta) => solicitar(router, metodo, ruta, { body })
            : await comoRol(t, vencida ? 'administrador' : actor, { vencida });
        const esperado = actor === 'sin sesión' || vencida ? 401 : 403;
        const operaciones = [
            [cuentas, [['GET', '/lista'], ...crud.slice(1)]],
            [productos, actor === 'usuario' ? [['DELETE', detalle]] : [...crud, ['PUT', '/recargar' + detalle]]],
        ];
        if (actor !== 'usuario') operaciones.push([vendedores, crud]);

        for (const [router, rutas] of operaciones) {
            for (const [metodo, ruta] of rutas) {
                const respuesta = await pedir(router, metodo, ruta, body);
                assert.equal(respuesta.codigo, esperado, metodo + ' ' + ruta);
                assert.deepEqual(Object.keys(respuesta.datos), ['error']);
                assert.equal(typeof respuesta.datos.error, 'string');
            }
        }
        // El soporte de aislamiento falla al cierre ante cualquier escritura de colección.
    });
}

test('D02 · la baja de producto requiere una sesión consultable y vigente', async t => {
    aislarPersistencia(t);
    const { default: productos } = await import('../../src/routes/helado.routes.js');
    const { default: Sesion } = await import('../../src/models/sesion.models.js');
    const pedir = await comoRol(t, 'administrador');
    const consulta = t.mock.method(Sesion.collection, 'findOne', async () => null);
    assert.equal((await pedir(productos, 'DELETE', detalle)).codigo, 401);
    consulta.mock.mockImplementation(async () => { throw new Error('Fallo sintético'); });
    assert.deepEqual(await pedir(productos, 'DELETE', detalle), {
        codigo: 503, datos: { error: 'Servicio de sesión no disponible' },
    });
});
