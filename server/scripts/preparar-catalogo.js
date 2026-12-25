// Convierte un export del catálogo anterior al modelo de productos vigente.
// Solo lee y escribe archivos: no carga variables de entorno ni se conecta a MongoDB.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import Helado, { tiposProducto } from '../src/modules/productos/helado.models.js';
import { camposPrecio, errorPrecios } from '../src/modules/productos/precios.js';

const OMITIR = 'omitir';
const camposConocidos = ['_id', 'nombre', 'imagen', 'estado', ...camposPrecio, 'createdAt', 'updatedAt', '__v', 'cantidadCaja', 'stock'];

// Los exports en Extended JSON canónico envuelven los números.
function numero(valor) {
    const envuelto = valor?.$numberInt ?? valor?.$numberLong ?? valor?.$numberDouble;
    return envuelto === undefined ? valor : Number(envuelto);
}

const idDe = producto => String(producto?._id?.$oid ?? producto?._id ?? '');

export function plantillaTipos(productos) {
    return productos.map(p => ({ id: idDe(p), nombre: p.nombre, activo: p.estado, tipo: '' }));
}

export function clasificarTodos(productos, tipo) {
    return plantillaTipos(productos).map(fila => ({ ...fila, tipo }));
}

export function prepararCatalogo(productos, clasificacion) {
    const tipos = new Map(clasificacion.map(c => [c.id, c.tipo]));
    const documentos = [];
    const errores = [];
    const avisos = [];
    const omitidos = [];
    const ids = new Set();
    const nombres = new Set();

    for (const producto of productos) {
        const id = idDe(producto);
        const rotulo = `${producto?.nombre ?? '(sin nombre)'} [${id || 'sin id'}]`;
        if (!/^[0-9a-f]{24}$/i.test(id)) { errores.push(`${rotulo}: _id inválido`); continue; }
        if (ids.has(id)) { errores.push(`${rotulo}: _id repetido`); continue; }
        ids.add(id);

        const tipo = tipos.get(id);
        if (tipo === OMITIR) { omitidos.push(rotulo); continue; }
        if (!tiposProducto.includes(tipo)) {
            errores.push(`${rotulo}: falta el tipo (${[...tiposProducto, OMITIR].join(', ')})`);
            continue;
        }

        const precios = Object.fromEntries(camposPrecio.map(c => [c, numero(producto[c])]));
        const motivo = errorPrecios(precios);
        if (motivo) { errores.push(`${rotulo}: ${motivo}`); continue; }
        if (typeof producto.nombre !== 'string' || !producto.nombre.trim()) {
            errores.push(`${rotulo}: falta el nombre`);
            continue;
        }
        if (typeof producto.estado !== 'boolean') { errores.push(`${rotulo}: estado debe ser true o false`); continue; }

        const datos = { nombre: producto.nombre, ...precios, tipo, estado: producto.estado };
        if (producto.imagen) datos.imagen = producto.imagen;
        const invalido = new Helado(datos).validateSync();
        if (invalido) { errores.push(`${rotulo}: ${invalido.message}`); continue; }

        const ajenos = Object.keys(producto).filter(campo => !camposConocidos.includes(campo));
        if (ajenos.length) avisos.push(`${rotulo}: campos no previstos que se descartan: ${ajenos.join(', ')}`);
        if (!/^https?:\/\//i.test(producto.imagen ?? '')) avisos.push(`${rotulo}: sin URL de imagen http(s)`);
        const clave = `${tipo}:${producto.nombre.trim().toLowerCase()}`;
        if (nombres.has(clave)) avisos.push(`${rotulo}: nombre repetido en ${tipo}`);
        nombres.add(clave);

        // Se conserva el _id: un segundo intento de carga falla por clave duplicada.
        const documento = { _id: { $oid: id }, ...datos, __v: 0 };
        for (const campo of ['createdAt', 'updatedAt']) {
            if (producto[campo]) documento[campo] = producto[campo].$date ? producto[campo] : { $date: producto[campo] };
        }
        documentos.push(documento);
    }

    for (const id of tipos.keys()) {
        if (!ids.has(id)) errores.push(`Clasificación sin producto en el export: ${id}`);
    }

    return { documentos, errores, avisos, omitidos };
}

function leerLista(ruta) {
    const datos = JSON.parse(readFileSync(ruta, 'utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(datos) || !datos.length) throw new Error(`${ruta}: se esperaba un arreglo JSON con elementos.`);
    return datos;
}

// 'wx' evita sobrescribir una clasificación ya completada o una salida anterior.
export function guardar(ruta, datos) {
    writeFileSync(ruta, JSON.stringify(datos, null, 2), { flag: 'wx' });
}

// Informa el resultado y devuelve false sin escribir la salida si hay errores.
export function informarYGuardar({ documentos, errores, avisos, omitidos }, salida) {
    avisos.forEach(a => console.log(`Aviso · ${a}`));
    errores.forEach(e => console.error(`Error · ${e}`));
    const porTipo = tiposProducto.map(t => `${t}: ${documentos.filter(d => d.tipo === t).length}`).join(', ');
    console.log(`Convertibles ${documentos.length} (${porTipo}). Omitidos ${omitidos.length}. Errores ${errores.length}.`);
    if (errores.length) {
        console.error('No se generó el archivo de carga.');
        return false;
    }
    guardar(salida, documentos);
    console.log(`Archivo listo para revisar: ${salida}`);
    return true;
}

function principal([orden, origen, clasificacion, salida]) {
    if (orden === 'plantilla' && origen && clasificacion) {
        const filas = plantillaTipos(leerLista(origen));
        guardar(clasificacion, filas);
        console.log(`${filas.length} productos para clasificar en ${clasificacion}`);
    } else if (orden === 'convertir' && origen && clasificacion && salida) {
        const productos = leerLista(origen);
        // En lugar del archivo se puede indicar un tipo único para todos.
        const filas = tiposProducto.includes(clasificacion)
            ? clasificarTodos(productos, clasificacion)
            : leerLista(clasificacion);
        if (!informarYGuardar(prepararCatalogo(productos, filas), salida)) process.exitCode = 1;
    } else {
        console.error('Uso:\n  plantilla <export.json> <tipos.json>\n  convertir <export.json> <tipos.json|helados> <salida.json>');
        process.exitCode = 1;
    }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) principal(process.argv.slice(2));
