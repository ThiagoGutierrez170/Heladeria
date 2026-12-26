import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boton, clic, montar, ruta } from './support/dom.js';
import { resumirVentas } from '../../../server/src/modules/ventas/resumen.js';

// La respuesta sale del mismo cálculo que usa el servidor.
const resumen = notas => resumirVentas(notas, new Date('2026-12-25T15:00:00Z'));
const venta = {
    estado: 'finalizado', fechaFinalizacion: '2026-12-25T12:00:00Z', tipo: 'helados', turno: 'dia',
    catalogo: [{ helado_id: 'A', nombre: 'Crema sintética', cantidad_vendida: 8, costo: 2000, precioBase: 3000, precioVenta: 5000 }],
};
const texto = () => document.body.textContent;
const indicador = nombre => document.querySelector(`[data-indicador="${nombre}"]`).textContent;

for (const rol of ['administrador', 'usuario']) {
    test('resumen de ventas visible para ' + rol, async t => {
        await montar(t, { inicio: '/resumen-ventas', rol, respuestas: { 'GET /ventas/resumen': resumen([venta]) } });
        assert.match(indicador('Ventas al público'), /40\.000 Gs/);
        assert.match(indicador('Ingreso bruto del negocio'), /24\.000 Gs/);
        assert.match(indicador('Costo de mercadería'), /16\.000 Gs/);
        assert.match(indicador('Ganancia del negocio'), /8\.000 Gs/);
        assert.match(indicador('Ganancia de vendedores'), /16\.000 Gs/);
        assert.match(indicador('Productos vendidos'), /8/);
        assert.match(indicador('Notas finalizadas'), /1/);
        assert.match(texto(), /1\. Crema sintética/);
        assert.equal(document.querySelectorAll('[aria-label="Ganancia real por día"] li').length, 7);
        assert.match(texto(), /Sin ventas/);
        assert.match(texto(), /Mejor día/);
        await clic(document.querySelector('[aria-label="Menú de navegación"]'));
        assert.ok(document.querySelector('a[href="/resumen-ventas"]'));
    });
}

test('los botones cambian gráfico, acumulado, promedio y mejor día', async t => {
    await montar(t, { inicio: '/resumen-ventas', respuestas: {
        'GET /ventas/resumen': { ...resumen([venta]), notasSinFecha: 2 },
    } });
    const elegido = () => [...document.querySelectorAll('[aria-label="Indicador"] button[aria-pressed="true"]')].map(b => b.textContent);
    const acumulado = () => document.querySelector('[data-acumulado]').textContent;
    assert.deepEqual(elegido(), ['Ganancia real']);
    assert.match(acumulado(), /Acumulado8\.000 Gs.*Promedio diario1\.143 Gs.*Mejor día.*8\.000 Gs/);
    for (const [boton_, total, promedio] of [['Venta total', '40.000', '5.714'], ['Ganancia base', '24.000', '3.429']]) {
        await clic(boton(boton_));
        assert.deepEqual(elegido(), [boton_]);
        assert.ok(acumulado().includes(`Acumulado${total} Gs`) && acumulado().includes(`Promedio diario${promedio} Gs`));
        assert.ok(document.querySelector(`[aria-label="${boton_} por día"]`).textContent.includes(total + ' Gs'));
    }
    await clic(boton('Ganancia base')); // Volver a pulsar no deja el gráfico sin indicador.
    assert.deepEqual(elegido(), ['Ganancia base']);
    assert.match(texto(), /No se incluyen 2 notas finalizadas sin fecha/);
});

test('sin notas finalizadas muestra el vacío y los 7 días', async t => {
    await montar(t, { inicio: '/resumen-ventas', respuestas: { 'GET /ventas/resumen': resumen([]) } });
    assert.match(texto(), /No hay notas finalizadas en los últimos 7 días/);
    assert.equal(document.querySelectorAll('[aria-label="Ganancia real por día"] li').length, 7);
    assert.equal(document.querySelector('[data-indicador]'), null);
});

test('un fallo permite reintentar', async t => {
    const respuestas = { 'GET /ventas/resumen': Object.assign(new Error('fallo'), { response: { status: 500, data: {} } }) };
    await montar(t, { inicio: '/resumen-ventas', respuestas });
    assert.match(texto(), /No se pudo cargar el resumen de ventas/);
    respuestas['GET /ventas/resumen'] = resumen([venta]);
    await clic(boton('Reintentar'));
    assert.match(indicador('Ventas al público'), /40\.000 Gs/);
});

test('el supervisor no accede por URL ni ve el acceso en el menú', async t => {
    // Sin respuesta preparada: cualquier pedido del resumen haría fallar la prueba.
    const { peticiones } = await montar(t, { inicio: '/resumen-ventas', rol: 'supervisor' });
    assert.equal(ruta(), '/resumen-ventas');
    assert.match(texto(), /Acceso prohibido/);
    assert.equal(peticiones.length, 0);
    await clic(document.querySelector('[aria-label="Menú de navegación"]'));
    assert.equal(document.querySelector('a[href="/resumen-ventas"]'), null);
});
