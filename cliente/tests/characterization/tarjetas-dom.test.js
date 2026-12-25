import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boton, campos, clic, escribir, montar, ruta } from './support/dom.js';

// jsdom no calcula medios: se simula una pantalla angosta para montar las tarjetas en lugar de la grilla.
function celular(t) {
    window.matchMedia = media => ({
        matches: media.includes('max-width'), media,
        addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
    });
    t.after(() => { delete window.matchMedia; });
}
const texto = () => document.body.textContent;
const botones = nombre => campos('button[aria-label="' + nombre + '"]');
const buscar = (etiqueta, valor) => escribir(document.querySelector('input[aria-label="' + etiqueta + '"]'), valor);
const producto = i => ({ _id: 'H' + i, nombre: 'Producto ' + String(i).padStart(2, '0'), tipo: 'helados', estado: true,
    imagen: '/f.png', costo: 1500, precioBase: 3500, precioVenta: 5000 });
const vendedor = (i, nombre, estado = true) => ({ _id: 'V' + i, nombre, apellido: 'Prueba', anioNacimiento: null, ci: '1', estado });

test('B11 · tarjetas de productos: precios en guaraníes, búsqueda, paginación y detalle', async t => {
    celular(t);
    await montar(t, { inicio: '/helados', rol: 'administrador',
        respuestas: { 'GET /helado/': Array.from({ length: 21 }, (_, i) => producto(i + 1)) } });
    assert.equal(document.querySelector('.ag-root-wrapper'), null);
    assert.match(texto(), /helados · 5\.000 Gs/);
    assert.doesNotMatch(texto(), /\$/);
    assert.equal(botones('Editar').length, 20);
    await clic(boton('2'));
    assert.match(texto(), /Producto 21/);
    assert.equal(botones('Editar').length, 1);
    await buscar('Buscar productos por nombre', 'producto 03');
    assert.equal(botones('Editar').length, 1);
    assert.match(texto(), /Producto 03/);
    await clic(botones('Información')[0]);
    const dialogo = () => document.querySelector('[role="dialog"]').textContent;
    assert.match(dialogo(), /Costo1\.500 Gs/);
    assert.match(dialogo(), /Precio venta5\.000 Gs/);
});

test('B11 · tarjetas de productos: editar y baja confirmada', async t => {
    celular(t);
    const { peticiones } = await montar(t, { inicio: '/helados', rol: 'administrador',
        respuestas: { 'GET /helado/': [producto(1)], 'DELETE /helado/H1': {}, 'GET /helado/H1': producto(1) } });
    await clic(botones('Eliminar')[0]);
    await clic(document.querySelector('.swal2-confirm'));
    assert.deepEqual(peticiones.map(p => p.clave), ['GET /helado/', 'DELETE /helado/H1']);
    assert.match(texto(), /Todavía no hay productos/);
});

test('B11 · tarjetas de productos: editar abre el producto elegido', async t => {
    celular(t);
    await montar(t, { inicio: '/helados', respuestas: { 'GET /helado/': [producto(1)], 'GET /helado/H1': producto(1) } });
    assert.equal(botones('Eliminar').length, 0);
    await clic(botones('Editar')[0]);
    assert.equal(ruta(), '/editar-helado/H1');
});

test('B11 · tarjetas de vendedores: búsqueda, detalle, baja y edición', async t => {
    celular(t);
    const { peticiones } = await montar(t, { inicio: '/vendedores', respuestas: {
        'GET /vendedor/': [vendedor(1, 'Vera'), vendedor(2, 'Wanda', false)], 'DELETE /vendedor/V2': {}, 'GET /vendedor/V1': vendedor(1, 'Vera'),
    } });
    assert.equal(document.querySelector('.ag-root-wrapper'), null);
    await buscar('Buscar vendedor por nombre', 'wanda');
    assert.doesNotMatch(texto(), /Vera Prueba/);
    await clic(botones('Información')[0]);
    assert.match(document.querySelector('[role="dialog"]').textContent, /Wanda.*Sin dato.*Inactivo/);
    assert.doesNotMatch(document.querySelector('[role="dialog"]').textContent, /Contacto|Edad/);
    await clic(boton('Cerrar'));
    await clic(botones('Eliminar')[0]);
    await clic(document.querySelector('.swal2-confirm'));
    assert.ok(peticiones.some(p => p.clave === 'DELETE /vendedor/V2'));
    await clic(document.querySelector('.swal2-confirm'));
    await buscar('Buscar vendedor por nombre', '');
    await clic(botones('Editar')[0]);
    assert.equal(ruta(), '/editar-vendedor/V1');
});

test('B11 · desmarcar el estado desactiva al vendedor y marcarlo lo reactiva', async t => {
    const { peticiones } = await montar(t, { inicio: '/editar-vendedor/V1', respuestas: {
        'GET /vendedor/V1': vendedor(1, 'Vera'), 'PUT /vendedor/V1': {}, 'GET /vendedor/': [],
    } });
    const casilla = document.querySelector('input[name="estado"]');
    await clic(casilla);
    assert.equal(casilla.checked, false);
    assert.match(texto(), /Inactivo/);
    await clic(casilla);
    assert.equal(casilla.checked, true);
    await clic(casilla);
    await clic(boton('Actualizar'));
    const enviado = peticiones.find(p => p.clave === 'PUT /vendedor/V1').cuerpo;
    assert.equal(enviado.estado, false);
    assert.equal('edad' in enviado || 'contacto' in enviado, false);
    assert.equal(document.querySelector('input[name="anioNacimiento"]')?.required ?? false, false);
    await clic(document.querySelector('.swal2-confirm'));
});

test('las tarjetas muestran el turno registrado en cada nota activa', async t => {
    const nota = (_id, turno) => ({ _id, turno, playa: 'Evento', vendedor_id: { nombre: 'Vera', apellido: _id } });
    await montar(t, { inicio: '/notas-activas', respuestas: {
        'GET /nota/activas': [nota('N1', 'dia'), nota('N2', 'noche'), nota('N3')],
    } });
    const turnos = campos('[data-turno]');
    assert.deepEqual(turnos.map(e => [e.dataset.turno, e.textContent]), [['dia', 'Día'], ['noche', 'Noche']]);
    assert.ok(turnos.every(e => e.querySelector('svg')));
});

for (const [inicio, rol, ruta_] of [
    ['/registro-finalizados', 'usuario', '/nota/finalizadas'],
    ['/S-registro-finalizados', 'supervisor', '/nota/finalizadas/supervisor'],
]) {
    test('las tarjetas finalizadas muestran el turno cuando llega: ' + rol, async t => {
        celular(t);
        const respuestas = new Proxy({}, {
            getOwnPropertyDescriptor: (_, clave) => clave.startsWith('GET ' + ruta_) ? { configurable: true, enumerable: true } : undefined,
            get: () => ({ totalPages: 1, notas: [{ _id: 'F1', turno: 'noche', playa: 'Evento', createdAt: '2026-12-25T12:00:00Z',
                vendedor_id: { nombre: 'Vera', apellido: 'Prueba' } }] }),
        });
        await montar(t, { inicio, rol, respuestas });
        assert.deepEqual(campos('[data-turno]').map(e => e.textContent), ['Noche']);
    });
}
