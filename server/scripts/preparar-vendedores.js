// Convierte un export de los vendedores anteriores al modelo vigente.
// Solo lee y escribe archivos: no carga variables de entorno ni se conecta a MongoDB.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import Vendedor from '../src/modules/vendedores/vendedor.models.js';
import { guardar } from './preparar-catalogo.js';

const obligatorios = ['nombre', 'apellido', 'ci'];
// 'edad' y 'contacto' se retiraron del modelo. No se calcula el año a partir de la edad.
const camposConocidos = ['_id', ...obligatorios, 'anioNacimiento', 'estado', 'createdAt', 'updatedAt', '__v', 'edad', 'contacto'];

export function prepararVendedores(vendedores) {
    const documentos = [];
    const errores = [];
    const avisos = [];
    const ids = new Set();
    const cedulas = new Set();
    const parecidas = new Set();
    const nombres = new Set();

    for (const vendedor of vendedores) {
        const id = String(vendedor?._id?.$oid ?? vendedor?._id ?? '');
        const rotulo = `${vendedor?.nombre ?? '(sin nombre)'} ${vendedor?.apellido ?? ''} [${id || 'sin id'}]`;
        if (!/^[0-9a-f]{24}$/i.test(id)) { errores.push(`${rotulo}: _id inválido`); continue; }
        if (ids.has(id)) { errores.push(`${rotulo}: _id repetido`); continue; }
        ids.add(id);

        const faltantes = obligatorios.filter(c => typeof vendedor[c] !== 'string' || !vendedor[c].trim());
        if (faltantes.length) { errores.push(`${rotulo}: falta o no es texto: ${faltantes.join(', ')}`); continue; }
        if (typeof vendedor.estado !== 'boolean') { errores.push(`${rotulo}: estado debe ser true o false`); continue; }

        const { nombre, apellido, ci, estado } = vendedor;
        const datos = { nombre, apellido, ci, estado };
        const anio = vendedor.anioNacimiento?.$numberInt ?? vendedor.anioNacimiento;
        if (anio !== undefined && anio !== null) datos.anioNacimiento = Number(anio);
        const invalido = new Vendedor(datos).validateSync();
        if (invalido) { errores.push(`${rotulo}: ${invalido.message}`); continue; }

        // La base exige cédulas únicas: un duplicado exacto haría fallar la importación.
        if (cedulas.has(ci)) { errores.push(`${rotulo}: cédula repetida`); continue; }
        cedulas.add(ci);
        const soloCaracteres = ci.replace(/[^0-9a-z]/gi, '').toLowerCase();
        if (parecidas.has(soloCaracteres)) avisos.push(`${rotulo}: cédula igual a otra salvo puntos o espacios`);
        parecidas.add(soloCaracteres);
        const completo = `${nombre} ${apellido}`.trim().toLowerCase();
        if (nombres.has(completo)) avisos.push(`${rotulo}: nombre y apellido repetidos`);
        nombres.add(completo);
        const ajenos = Object.keys(vendedor).filter(campo => !camposConocidos.includes(campo));
        if (ajenos.length) avisos.push(`${rotulo}: campos no previstos que se descartan: ${ajenos.join(', ')}`);

        const documento = { _id: { $oid: id }, ...datos, __v: 0 };
        for (const campo of ['createdAt', 'updatedAt']) {
            if (vendedor[campo]) documento[campo] = vendedor[campo].$date ? vendedor[campo] : { $date: vendedor[campo] };
        }
        documentos.push(documento);
    }

    return { documentos, errores, avisos };
}

function principal([origen, salida]) {
    if (!origen || !salida) {
        console.error('Uso: preparar-vendedores.js <vendedores-original.json> <vendedores-v2.json>');
        process.exitCode = 1;
        return;
    }
    const vendedores = JSON.parse(readFileSync(origen, 'utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(vendedores) || !vendedores.length) throw new Error('Se esperaba un arreglo JSON con vendedores.');
    const { documentos, errores, avisos } = prepararVendedores(vendedores);
    avisos.forEach(a => console.log(`Aviso · ${a}`));
    errores.forEach(e => console.error(`Error · ${e}`));
    const activos = documentos.filter(d => d.estado).length;
    console.log(`Leídos ${vendedores.length}. Convertibles ${documentos.length} (activos ${activos}, inactivos ${documentos.length - activos}). Errores ${errores.length}.`);
    if (errores.length) {
        console.error('No se generó el archivo de carga.');
        process.exitCode = 1;
        return;
    }
    guardar(salida, documentos);
    console.log(`Archivo listo para revisar: ${salida}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) principal(process.argv.slice(2));
