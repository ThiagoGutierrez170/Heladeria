// B06 · respuestas literales de las ramas que la suite no recorría, fijadas antes de reorganizar los módulos.
// Cada caso declara las únicas operaciones de colección admitidas. El diagnóstico registra la respuesta
// y el orden de las operaciones para comparar dos revisiones.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aislarPersistencia, comoRol } from '../support/router-aislado.js';

const ID = '000000000000000000000061';
const OTRO = '000000000000000000000062';
const fallo = () => { throw new Error('fallo interno sintético'); };
const duplicado = () => { throw Object.assign(new Error('duplicado'), { code: 11000 }); };
const lista = filas => () => ({ toArray: async () => structuredClone(filas) });
const listaRota = () => ({ toArray: async () => fallo() });
const uno = doc => async () => structuredClone(doc);
const interno = 'No se pudo completar la operación.';
const err = error => ({ error });
const conDetalle = error => ({ error, detalle: interno });

const cuenta = { nombreUsuario: 'Ana', correo: 'ana@example.invalid', rol: 'usuario' };
const vendedor = { nombre: 'Ada', apellido: 'Prueba', anioNacimiento: 1990, ci: 'V-1', estado: true };
const precios = { costo: 1, precioBase: 2, precioVenta: 3 };
const producto = { nombre: 'P', ...precios, tipo: 'helados', estado: true };
const activa = { _id: ID, estado: 'activo', tipo: 'helados', turno: 'dia', playa: 'Evento',
    vendedor_id: OTRO, catalogo: [], recargas: [], __v: 0 };
const alta = { claveOperacion: 'c1', vendedor_id: OTRO, playa: 'Evento', catalogo: [{ helado_id: ID, cantidad_inicial: 1 }] };
const escritura = { claveOperacion: 'c1', revision: 0 };

// [router, método, ruta, cuerpo, operaciones permitidas, estado, cuerpo esperado]
const casos = [
    // Usuarios
    ['usuario', 'POST', '/', {}, {}, 400, err('Faltan datos')],
    ['usuario', 'POST', '/', { ...cuenta, contraseña: 'x' }, { Usuario: { findOne: uno({ _id: OTRO }) } }, 400, err('El correo ya está registrado')],
    ['usuario', 'POST', '/', { ...cuenta, contraseña: 'x' }, { Usuario: { findOne: fallo } }, 500, err('Error al crear el usuario')],
    ['usuario', 'PUT', '/' + OTRO, {}, {}, 400, err('Faltan datos')],
    ['usuario', 'PUT', '/' + OTRO, cuenta, { Usuario: { findOne: uno(null) } }, 404, err('Usuario no encontrado')],
    ['usuario', 'PUT', '/' + OTRO, cuenta, { Usuario: { findOne: uno({ _id: OTRO, rol: 'usuario' }), findOneAndUpdate: uno(null) } }, 409, err('La cuenta cambió durante la edición')],
    ['usuario', 'PUT', '/no-es-un-id', cuenta, {}, 500, err('Error al actualizar el usuario')],
    ['usuario', 'GET', '/' + OTRO, {}, { Usuario: { findOne: uno(null) } }, 404, err('Usuario no encontrado')],
    ['usuario', 'GET', '/no-es-un-id', {}, {}, 400, err('Error al traer el usuario')],
    ['usuario', 'DELETE', '/' + OTRO, {}, { Usuario: { findOne: uno(null) } }, 404, err('Usuario no encontrado')],
    ['usuario', 'DELETE', '/no-es-un-id', {}, {}, 500, err('Error al eliminar el usuario')],
    ['usuario', 'GET', '/lista', {}, { Usuario: { find: listaRota } }, 500, err('Error al obtener la lista de usuarios')],

    // Vendedores
    ['vendedor', 'POST', '/', {}, {}, 400, err('Faltan datos obligatorios')],
    ['vendedor', 'POST', '/', vendedor, { Vendedor: { insertOne: fallo } }, 400, conDetalle('Error al crear el vendedor')],
    ['vendedor', 'GET', '/', {}, { Vendedor: { find: listaRota } }, 500, conDetalle('Error al obtener vendedores')],
    ['vendedor', 'GET', '/x', {}, {}, 400, err('ID inválido')],
    ['vendedor', 'GET', '/' + ID, {}, { Vendedor: { findOne: uno(null) } }, 404, err('Vendedor no encontrado')],
    ['vendedor', 'GET', '/' + ID, {}, { Vendedor: { findOne: fallo } }, 500, conDetalle('Error al obtener el vendedor')],
    ['vendedor', 'PUT', '/x', vendedor, {}, 400, err('ID de vendedor inválido')],
    ...[['nombre', 'Nombre'], ['apellido', 'Apellido'], ['ci', 'CI'], ['estado', 'Estado']].map(([campo, visible]) =>
        ['vendedor', 'PUT', '/' + ID, { ...vendedor, [campo]: undefined }, {}, 400, err('El campo ' + visible + ' es obligatorio')]),
    ['vendedor', 'PUT', '/' + ID, { ...vendedor, estado: 'on' }, { Vendedor: { findOneAndUpdate: uno(null) } }, 404, err('Vendedor no encontrado en la base de datos')],
    ['vendedor', 'PUT', '/' + ID, vendedor, { Vendedor: { findOneAndUpdate: duplicado } }, 400, err('El número de CI ya está registrado por otro vendedor.')],
    ['vendedor', 'PUT', '/' + ID, vendedor, { Vendedor: { findOneAndUpdate: fallo } }, 500, conDetalle('Error interno al actualizar el vendedor')],
    ...['1899', 1990.5, 3000, 'treinta'].flatMap(anioNacimiento => [['POST', '/'], ['PUT', '/' + ID]].map(([metodo, ruta]) =>
        ['vendedor', metodo, ruta, { ...vendedor, anioNacimiento }, {}, 400,
            err(`El año de nacimiento debe ser un año entre 1900 y ${new Date().getFullYear()}.`)])),
    ['vendedor', 'DELETE', '/x', {}, {}, 400, err('ID inválido')],
    ['vendedor', 'DELETE', '/' + ID, {}, { Nota: { findOne: uno(null) }, Vendedor: { findOneAndDelete: uno(null) } }, 404, err('Vendedor no encontrado')],
    ['vendedor', 'DELETE', '/' + ID, {}, { Nota: { findOne: fallo } }, 500, conDetalle('Error al eliminar el vendedor')],

    // Productos
    ['helado', 'POST', '/', { ...producto, stock: 1 }, {}, 400, err('Campo de producto inválido')],
    ['helado', 'POST', '/', { ...producto, nombre: '' }, {}, 400, { error: 'Error de validación al crear el helado', detalle: 'Compruebe los datos del producto.' }],
    ['helado', 'POST', '/', producto, { Helado: { insertOne: fallo } }, 500, conDetalle('Error al crear el helado')],
    ['helado', 'GET', '/', {}, { Helado: { find: listaRota } }, 500, conDetalle('Error al obtener helados')],
    ['helado', 'PUT', '/x', {}, {}, 400, err('ID inválido')],
    ['helado', 'PUT', '/' + ID, { nombre: 'P' }, { Helado: { findOneAndUpdate: uno(null) } }, 404, err('Helado no encontrado')],
    ['helado', 'PUT', '/' + ID, { nombre: '' }, {}, 400, { error: 'Error de validación al actualizar el helado', detalle: 'Compruebe los datos del producto.' }],
    ['helado', 'PUT', '/' + ID, { estado: 'quizás' }, {}, 400, err('ID de helado inválido.')],
    ['helado', 'PUT', '/' + ID, { nombre: 'P' }, { Helado: { findOneAndUpdate: fallo } }, 500, conDetalle('Error interno del servidor')],
    ['helado', 'DELETE', '/x', {}, {}, 400, err('ID inválido')],
    ['helado', 'DELETE', '/' + ID, {}, { Nota: { findOne: uno(null) }, Helado: { findOneAndDelete: uno(null) } }, 404, err('Helado no encontrado')],
    ['helado', 'DELETE', '/' + ID, {}, { Nota: { findOne: fallo } }, 500, conDetalle('Error al eliminar el helado')],

    // Notas: apertura y operaciones
    ['nota', 'POST', '/', { ...alta, tipo: 'otro' }, { Nota: { findOne: uno(null) } }, 400, err('Tipo, turno o catálogo inválido')],
    ['nota', 'POST', '/', { ...alta, catalogo: [{ helado_id: 'x' }] }, { Nota: { findOne: uno(null) } }, 400, err('ID de producto inválido')],
    ['nota', 'POST', '/', alta, { Nota: { findOne: uno(null), insertOne: fallo }, Helado: { find: lista([{ _id: ID, tipo: 'helados' }]) } }, 500, { error: 'No se pudo confirmar la operación', detalle: interno }],
    ['nota', 'PUT', '/activas/x', escritura, {}, 400, err('ID inválido')],
    ['nota', 'PUT', '/recargar/x', escritura, {}, 400, err('ID inválido')],
    ['nota', 'PUT', '/activas/' + ID, {}, {}, 400, err('Se requiere una clave de operación y la revisión observada de la nota')],
    ['nota', 'PUT', '/activas/' + ID, { ...escritura, turno: 'tarde' }, { Nota: { findOne: uno(activa) } }, 400, err('Turno inválido')],
    ['nota', 'PUT', '/activas/' + ID, { ...escritura, catalogoNuevosDatos: 'x' }, { Nota: { findOne: uno(activa) } }, 400, err('Catálogo inválido')],
    ['nota', 'PUT', '/recargar/' + ID, escritura, { Nota: { findOne: uno(activa) } }, 400, err('Recargas inválidas')],
    ['nota', 'PUT', '/activas/' + ID + '/finalizar', escritura, { Nota: { findOne: uno(activa) } }, 400, err('Devoluciones inválidas')],
    ['nota', 'PUT', '/finalizadas/' + ID, escritura, { Nota: { findOne: uno({ ...activa, estado: 'finalizado' }) } }, 400, err('heladoId y cantidadVendida son requeridos')],
    ['nota', 'DELETE', '/' + ID, { revision: 0 }, { Nota: { findOne: uno(null) } }, 404, err('Nota u operación no encontrada')],
    ['nota', 'DELETE', '/' + ID, { revision: 0 }, { Nota: { findOne: uno(activa), findOneAndDelete: uno(null) } }, 409, err('La nota cambió. Vuelva a abrirla antes de confirmar.')],
    ['nota', 'DELETE', '/' + ID, { revision: 0 }, { Nota: { findOne: fallo } }, 500, { error: 'No se pudo confirmar la operación', detalle: interno }],

    // Notas: lecturas
    ['nota', 'GET', '/operaciones/c1?notaId=x', {}, {}, 400, err('Consulta inválida')],
    ['nota', 'GET', '/operaciones/c1', {}, { Nota: { findOne: fallo } }, 500, err('No se pudo consultar la confirmación')],
    ['nota', 'GET', '/activas', {}, { Nota: { find: listaRota } }, 500, conDetalle('Error al obtener notas activas')],
    ['nota', 'GET', '/finalizadas', {}, { Nota: { find: listaRota } }, 500, conDetalle('Error al obtener notas finalizadas')],
    ['nota', 'GET', '/finalizadas/supervisor', {}, { Nota: { find: listaRota } }, 500, err('Error al obtener listado')],
    ['nota', 'GET', '/finalizadas/' + ID + '/factura', {}, { Nota: { findOne: fallo } }, 500, conDetalle('Error al generar la factura')],
    ['nota', 'GET', '/finalizadas/' + ID + '/detalle', {}, { Nota: { findOne: fallo } }, 500, conDetalle('Error al obtener el detalle de la nota')],
    ['nota', 'GET', '/finalizadas/' + ID + '/detalle-supervisor', {}, { Nota: { findOne: uno(null) } }, 404, err('Nota no encontrada')],
    ['nota', 'GET', '/finalizadas/' + ID + '/detalle-supervisor', {}, { Nota: { findOne: fallo } }, 500, err('Error al obtener detalle para supervisor')],
];

for (const [indice, [nombre, metodo, ruta, body, operaciones, codigo, datos]] of casos.entries()) {
    test(`B06 · ${indice} · ${metodo} ${nombre}${ruta} → ${codigo}`, async t => {
        aislarPersistencia(t);
        const pedir = await comoRol(t, 'administrador');
        const modelos = {};
        for (const modelo of ['usuario', 'vendedor', 'helado', 'nota']) {
            const { default: Modelo } = await import('../../src/modules/' + { nota: 'notas', helado: 'productos', vendedor: 'vendedores', usuario: 'usuarios' }[modelo] + '/' + modelo + '.models.js');
            modelos[Modelo.modelName] = Modelo;
        }
        const { default: router } = await import('../../src/modules/' + { nota: 'notas', helado: 'productos', vendedor: 'vendedores', usuario: 'usuarios' }[nombre] + '/' + nombre + '.routes.js');
        t.mock.method(modelos.Nota, 'init', async () => modelos.Nota);
        const llamadas = [];
        for (const [modelo, metodos] of Object.entries(operaciones)) {
            for (const [operacion, responder] of Object.entries(metodos)) {
                const coleccion = modelos[modelo].collection;
                // La autenticación ya consulta la cuenta propia: solo se sustituyen las demás lecturas.
                const autenticacion = modelo === 'Usuario' && operacion === 'findOne' ? coleccion.findOne : null;
                t.mock.method(coleccion, operacion, (...args) => {
                    const registrar = () => { llamadas.push(modelo + '.' + operacion); return responder(...args); };
                    if (!autenticacion) return operacion === 'find' ? registrar() : (async () => registrar())();
                    return autenticacion(...args).then(propia => propia ?? registrar());
                });
            }
        }
        const respuesta = await pedir(router, metodo, ruta, body);
        t.diagnostic(JSON.stringify({ indice, ...respuesta, llamadas }));
        assert.deepEqual(respuesta, { codigo, datos });
    });
}
