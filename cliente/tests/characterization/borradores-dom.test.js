// B07 · RF-07: recuperación de los cuatro formularios (C13, T25–T32).
// «Remontar» equivale a recargar o reabrir la pestaña: solo sobrevive localStorage.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { act } from 'react';
import { boton, campos, clic, escribir, montar, ruta } from './support/dom.js';
import { activa, completar, formularios, id, nota, valores } from './support/formularios.js';

const [apertura, edicion, recarga, cierre] = formularios;
const DIA = 24 * 60 * 60 * 1000;
const claveDe = (operacion, notaId = id, usuario = 'prueba') =>
    `heladeria:borrador:${usuario}:${operacion}:${operacion === 'crear' ? 'nueva' : notaId}`;
const claves = { apertura: 'crear', 'edición': 'editar', recarga: 'recargar', cierre: 'cerrar' };
const guardado = (operacion, notaId) => JSON.parse(localStorage.getItem(claveDe(operacion, notaId)));
const pendientes = () => Object.keys(localStorage).filter(k => k.startsWith('heladeria:envio:'));

const sinRed = () => new Error('Conexión interrumpida');
const fallo = (status, error = 'Error de prueba') =>
    Object.assign(new Error(error), { response: { status, data: { error } } });
const enviar = () => clic(document.querySelector('button[type="submit"]'));
const cerrarAlerta = async () => {
    const aceptar = document.querySelector('.swal2-popup.swal2-show .swal2-confirm') ?? document.querySelector('.swal2-confirm');
    await clic(aceptar);
    await act(async () => document.querySelector('.swal2-popup.swal2-hide')
        ?.dispatchEvent(new window.Event('animationend')));
};
const avisos = () => campos('.MuiAlert-message').map(a => a.textContent).join(' | ');
const escrituras = peticiones => peticiones.filter(p => !p.clave.startsWith('GET '));
const otraPestana = clave => act(async () => window.dispatchEvent(new window.StorageEvent('storage', { key: clave })));

for (const caso of formularios) {
    test('T25–T28 · ' + caso.nombre + ' se recupera tras recargar o reabrir, sin enviar nada', async t => {
        const { peticiones, remontar } = await montar(t, { inicio: caso.inicio, respuestas: caso.lecturas });
        assert.equal(avisos(), '');
        assert.equal(localStorage.getItem(claveDe(claves[caso.nombre])), null); // sin cambios no hay borrador
        await completar(caso);
        assert.match(avisos(), /Borrador guardado/);
        window.sessionStorage.clear(); // pestaña cerrada
        await remontar();
        assert.deepEqual(valores(), caso.borrador);
        assert.match(avisos(), /Borrador recuperado/);
        assert.deepEqual(escrituras(peticiones), []);
        const texto = localStorage.getItem(claveDe(claves[caso.nombre]));
        assert.ok(!texto.includes(localStorage.getItem('token')));
    });
}

test('T25 · descartar pide confirmación, repone el formulario y borra solo el borrador elegido', async t => {
    const { remontar } = await montar(t, { inicio: apertura.inicio, respuestas: apertura.lecturas });
    await completar(apertura);
    localStorage.setItem(claveDe('recargar'), '{"version":1,"actualizado":' + Date.now() + '}');
    const confirmar = t.mock.method(window, 'confirm', () => false);
    await clic(boton('Descartar borrador'));
    assert.deepEqual(valores(), apertura.borrador);
    confirmar.mock.mockImplementation(() => true);
    await clic(boton('Descartar borrador'));
    assert.deepEqual(valores(), apertura.inicial);
    assert.equal(guardado('crear'), null);
    assert.ok(guardado('recargar'));
    await remontar();
    assert.deepEqual(valores(), apertura.inicial);
});

test('T26 · las correcciones de recargas también se recuperan', async t => {
    const conRecarga = { ...nota, recargas: [{ _id: 'A', fecha: '2026-01-15T12:00:00.000Z',
        productos: [{ helado_id: 'H', cantidad: 2 }] }] };
    const { remontar } = await montar(t, { inicio: edicion.inicio, respuestas: {
        ...edicion.lecturas, ['GET ' + activa + '?vista=edicion']: conRecarga,
    } });
    const campo = () => document.querySelector('[aria-label="Recarga 1, Crema sintética"]');
    await escribir(campo(), '4');
    await remontar();
    assert.equal(campo().value, '4');
});

test('T27 · dos notas conservan cada recarga; la incierta no se reenvía sola y repite la clave', async t => {
    const otra = 'nota-18';
    const respuestas = { ...recarga.lecturas, ['GET /nota/activas/' + otra]: recarga.lecturas['GET ' + activa],
        [recarga.escritura]: sinRed(), 'GET /nota/activas': [] };
    const { peticiones, remontar } = await montar(t, { inicio: recarga.inicio, respuestas });
    localStorage.setItem(claveDe('recargar', otra), JSON.stringify({ version: 1, sello: 'x', ruta: '/nota/recargar/' + otra,
        revision: 4, actualizado: Date.now(), datos: { cantidades: { H: '7' } } }));
    await completar(recarga);
    await enviar();
    await cerrarAlerta();
    assert.match(avisos(), /envío sin confirmar/);
    const { claveOperacion } = escrituras(peticiones)[0].cuerpo;
    const consulta = 'GET /nota/operaciones/' + claveOperacion;
    respuestas[consulta] = fallo(404);
    await remontar();
    assert.deepEqual(valores(), ['3']);
    assert.match(avisos(), /envío sin confirmar/);
    assert.equal(escrituras(peticiones).length, 1);
    assert.equal(guardado('recargar', otra).datos.cantidades.H, '7');

    respuestas[recarga.escritura] = {};
    await enviar();
    await cerrarAlerta();
    assert.equal(escrituras(peticiones).length, 2);
    assert.equal(escrituras(peticiones)[1].cuerpo.claveOperacion, claveOperacion);
    assert.equal(guardado('recargar'), null);
    assert.ok(guardado('recargar', otra));
    assert.deepEqual(pendientes(), []);
});

test('T28 · cierre interrumpido y confirmado: se informa, se limpia y no se reenvía', async t => {
    const respuestas = { ...cierre.lecturas, [cierre.escritura]: sinRed(), ['GET /nota/finalizadas/' + id + '/factura']: {
        detallesFactura: [], vendedor: null, gananciaTotalBase: 0 } };
    const { peticiones, remontar } = await montar(t, { inicio: cierre.inicio, respuestas });
    await completar(cierre);
    await enviar();
    await cerrarAlerta();
    assert.ok(guardado('cerrar'));
    const { claveOperacion } = escrituras(peticiones)[0].cuerpo;
    respuestas['GET /nota/operaciones/' + claveOperacion] = { confirmacion: { notaId: id, revision: 5, claveOperacion } };
    // Ya finalizada, la nota dejó de estar activa.
    respuestas['GET ' + activa] = fallo(404);
    await remontar();
    assert.equal(ruta(), '/factura/' + id);
    assert.match(document.querySelector('.swal2-popup').textContent, /Envío confirmado/);
    assert.equal(escrituras(peticiones).length, 1);
    assert.equal(guardado('cerrar'), null);
    assert.deepEqual(pendientes(), []);
});

test('T29 · otra cuenta no ve ni aplica el borrador; el titular lo recupera', async t => {
    const { remontar } = await montar(t, { inicio: apertura.inicio, respuestas: apertura.lecturas });
    const propio = localStorage.getItem('token');
    await completar(apertura);
    const ajeno = 'prueba.' + Buffer.from(JSON.stringify({ id: 'otra', exp: Math.floor(Date.now() / 1000) + 3600 }))
        .toString('base64url') + '.firma';
    localStorage.setItem('token', ajeno);
    await remontar();
    assert.deepEqual(valores(), apertura.inicial);
    assert.equal(avisos(), '');
    localStorage.setItem('token', propio);
    await remontar();
    assert.deepEqual(valores(), apertura.borrador);
});

for (const caso of [edicion, recarga, cierre]) {
    test('T30 · ' + caso.nombre + ': con la nota modificada no se aplica, no se pisa y no se envía', async t => {
        const respuestas = { ...caso.lecturas };
        const { peticiones, remontar } = await montar(t, { inicio: caso.inicio, respuestas });
        await completar(caso);
        const antes = localStorage.getItem(claveDe(claves[caso.nombre]));
        const lectura = Object.keys(respuestas).find(k => k.startsWith('GET ' + activa));
        respuestas[lectura] = { ...respuestas[lectura], revision: 5 };
        await remontar();
        assert.match(avisos(), /La nota cambió/);
        assert.equal(document.querySelector('form input[type="number"]').value, caso.inicial.at(-1));
        await escribir(document.querySelector('form input[type="number"]'), '1');
        await enviar();
        assert.match(document.querySelector('.swal2-popup').textContent, /Resuelva el aviso del borrador/);
        await cerrarAlerta();
        assert.deepEqual(escrituras(peticiones), []);
        assert.equal(localStorage.getItem(claveDe(claves[caso.nombre])), antes);
        t.mock.method(window, 'confirm', () => true);
        await clic(boton('Descartar borrador'));
        assert.equal(guardado(claves[caso.nombre]), null);
    });
}

test('T30 · nota eliminada o finalizada: aviso, borrador conservado hasta descartarlo', async t => {
    const respuestas = { ...recarga.lecturas };
    const { remontar } = await montar(t, { inicio: recarga.inicio, respuestas });
    await completar(recarga);
    respuestas['GET ' + activa] = fallo(404);
    await remontar();
    await cerrarAlerta();
    assert.match(avisos(), /ya no está activa/);
    assert.ok(guardado('recargar'));
    t.mock.method(window, 'confirm', () => true);
    await clic(boton('Descartar borrador'));
    assert.equal(guardado('recargar'), null);
});

test('Sin conexión al cargar se conserva el borrador y se recupera después', async t => {
    const respuestas = { ...apertura.lecturas };
    const { remontar } = await montar(t, { inicio: apertura.inicio, respuestas });
    await completar(apertura);
    respuestas['GET /vendedor'] = sinRed();
    await remontar();
    await cerrarAlerta();
    assert.match(avisos(), /se recuperará/i);
    respuestas['GET /vendedor'] = apertura.lecturas['GET /vendedor'];
    await remontar();
    assert.deepEqual(valores(), apertura.borrador);
});

test('T31 · almacenamiento lleno: avisa, mantiene lo escrito en pantalla y permite enviar', async t => {
    const original = window.Storage.prototype.setItem;
    const { peticiones } = await montar(t, { inicio: apertura.inicio, respuestas: {
        ...apertura.lecturas, [apertura.escritura]: {}, 'GET /nota/activas': [],
    } });
    t.mock.method(window.Storage.prototype, 'setItem', function (clave, valor) {
        if (clave.startsWith('heladeria:')) throw new window.DOMException('lleno', 'QuotaExceededError');
        return original.call(this, clave, valor);
    });
    await completar(apertura);
    assert.match(avisos(), /No se puede guardar/);
    assert.doesNotMatch(avisos(), /Borrador guardado/);
    assert.deepEqual(valores(), apertura.borrador);
    await enviar();
    await cerrarAlerta();
    assert.equal(escrituras(peticiones).length, 1);
    assert.equal(ruta(), apertura.destino);
});

test('T31 · borrador purgado o ilegible: el formulario abre limpio y sin avisos', async t => {
    const { remontar } = await montar(t, { inicio: apertura.inicio, respuestas: apertura.lecturas });
    for (const contenido of [null, '{roto', '{"version":99}']) {
        if (contenido) localStorage.setItem(claveDe('crear'), contenido);
        await remontar();
        assert.deepEqual(valores(), apertura.inicial);
        assert.equal(avisos(), '');
    }
});

test('Caducidad de 7 días desde la última modificación, salvo envío incierto', async t => {
    const respuestas = { ...apertura.lecturas, 'GET /nota/operaciones/abc': fallo(404) };
    const { remontar } = await montar(t, { inicio: apertura.inicio, respuestas });
    await completar(apertura);
    const envejecer = dias => localStorage.setItem(claveDe('crear'),
        JSON.stringify({ ...guardado('crear'), actualizado: Date.now() - dias * DIA }));
    envejecer(6.9);
    await remontar();
    assert.deepEqual(valores(), apertura.borrador);
    envejecer(7.1);
    await remontar();
    assert.deepEqual(valores(), apertura.inicial);
    assert.equal(guardado('crear'), null);

    await completar(apertura);
    envejecer(30);
    localStorage.setItem('heladeria:envio:prueba:/nota', JSON.stringify({ version: 1, clave: 'abc', firma: '{}' }));
    await remontar();
    assert.deepEqual(valores(), apertura.borrador);
    assert.match(avisos(), /envío sin confirmar/);
    assert.equal(pendientes().length, 1);
});

test('Varias pestañas: nunca se sobrescribe en silencio', async t => {
    const respuestas = { ...apertura.lecturas, [apertura.escritura]: {} };
    const { peticiones } = await montar(t, { inicio: apertura.inicio, respuestas });
    await completar(apertura);
    const clave = claveDe('crear');
    const ajeno = cantidad => JSON.stringify({ ...guardado('crear'), sello: 'otra-' + cantidad,
        datos: { ...guardado('crear').datos, cantidades: { H: cantidad } } });
    const cantidad = () => document.querySelector('form input[type="number"]').value;

    localStorage.setItem(clave, ajeno(5));
    await otraPestana(clave);
    assert.match(avisos(), /cambió en otra pestaña/);
    await escribir(document.querySelector('form input[type="number"]'), '9');
    assert.equal(guardado('crear').datos.cantidades.H, 5);
    await enviar();
    await cerrarAlerta();
    assert.deepEqual(escrituras(peticiones), []);
    await clic(boton('Usar la otra pestaña'));
    assert.equal(cantidad(), '5');

    // Sin evento, la siguiente escritura detecta igualmente el cambio.
    localStorage.setItem(clave, ajeno(6));
    await escribir(document.querySelector('form input[type="number"]'), '2');
    assert.match(avisos(), /cambió en otra pestaña/);
    assert.equal(guardado('crear').datos.cantidades.H, 6);
    await clic(boton('Conservar esta pantalla'));
    assert.equal(guardado('crear').datos.cantidades.H, 2);

    // La otra pestaña confirmó y borró: no se recrea sin que el operador lo decida.
    localStorage.removeItem(clave);
    await otraPestana(clave);
    await escribir(document.querySelector('form input[type="number"]'), '3');
    assert.equal(guardado('crear'), null);
});

for (const confirmado of [true, false]) {
    test('T32 · alta sin respuesta, ' + (confirmado ? 'confirmada' : 'sin confirmación') + ' al reabrir', async t => {
        const respuestas = { ...apertura.lecturas, [apertura.escritura]: sinRed(), 'GET /nota/activas': [] };
        const { peticiones, remontar } = await montar(t, { inicio: apertura.inicio, respuestas });
        await completar(apertura);
        await enviar();
        await cerrarAlerta();
        const { claveOperacion } = escrituras(peticiones)[0].cuerpo;
        respuestas['GET /nota/operaciones/' + claveOperacion] = confirmado
            ? { confirmacion: { notaId: id, revision: 0, claveOperacion } } : fallo(404);
        await remontar();
        assert.equal(escrituras(peticiones).length, 1);
        assert.equal(ruta(), confirmado ? apertura.destino : apertura.inicio);
        assert.equal(guardado('crear') === null, confirmado);
        assert.equal(pendientes().length, confirmado ? 0 : 1);
        if (!confirmado) assert.deepEqual(valores(), apertura.borrador);
    });
}

test('Lo escrito después de un envío incierto se conserva aunque aquel se confirme', async t => {
    const respuestas = { ...apertura.lecturas, [apertura.escritura]: sinRed(), 'GET /nota/activas': [] };
    const { peticiones, remontar } = await montar(t, { inicio: apertura.inicio, respuestas });
    await completar(apertura);
    await enviar();
    await cerrarAlerta();
    await escribir(document.querySelector('form input[type="number"]'), '2');
    const { claveOperacion } = escrituras(peticiones)[0].cuerpo;
    respuestas['GET /nota/operaciones/' + claveOperacion] = { confirmacion: { notaId: id, revision: 0, claveOperacion } };
    await remontar();
    assert.equal(guardado('crear').datos.cantidades.H, 2);
});

test('CrearNota muestra el motivo que envía el servidor', async t => {
    await montar(t, { inicio: apertura.inicio, respuestas: {
        ...apertura.lecturas, [apertura.escritura]: fallo(404, 'Producto no encontrado'),
    } });
    await completar(apertura);
    await enviar();
    assert.match(document.querySelector('.swal2-popup').textContent, /Producto no encontrado/);
    assert.ok(guardado('crear'));
    assert.deepEqual(pendientes(), []);
});

for (const caso of [apertura, edicion, recarga]) {
    test(caso.nombre + ': un producto que dejó de estar disponible se informa y nunca se envía oculto', async t => {
        const respuestas = { ...caso.lecturas, [caso.escritura]: {}, 'GET /nota/activas': [] };
        const { peticiones, remontar } = await montar(t, { inicio: caso.inicio, respuestas });
        await completar(caso);
        const operacion = claves[caso.nombre];
        const registro = guardado(operacion);
        const mapa = registro.datos.iniciales ?? registro.datos.cantidades;
        mapa.RETIRADO = 9;
        localStorage.setItem(claveDe(operacion), JSON.stringify(registro));
        await remontar();
        assert.deepEqual(valores(), caso.borrador);
        assert.match(avisos(), /ya no está disponible/);
        await enviar();
        assert.doesNotMatch(JSON.stringify(escrituras(peticiones)[0].cuerpo), /RETIRADO/);
        await cerrarAlerta();
    });
}
