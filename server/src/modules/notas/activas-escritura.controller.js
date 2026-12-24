// Apertura, recarga y edición. operacionNota valida la clave, la revisión, el ID y el estado.
import Nota, { turnos } from './nota.models.js';
import { tiposProducto } from '../productos/helado.models.js';
import { guardar } from './operaciones-nota.js';
import { comprobarProductos } from './productos-de-nota.js';
import { sinHistorial } from './reglas-nota.js';

// Crear una nueva nota
export const Crear = async (req, res) => {
    const { vendedor_id, catalogo, playa, clima, tipo = 'helados', turno = 'dia' } = req.body;
    if (!tiposProducto.includes(tipo) || !turnos.includes(turno) || !Array.isArray(catalogo)) {
        return res.status(400).json({ error: 'Tipo, turno o catálogo inválido' });
    }
    const fallo = await comprobarProductos(catalogo.map(item => item?.helado_id), tipo);
    if (fallo) return res.status(fallo.codigo).json({ error: fallo.error });
    const iniciales = [];
    for (const { helado_id, cantidad_inicial } of catalogo) {
        if (!Number.isSafeInteger(cantidad_inicial) || cantidad_inicial < 0) {
            return res.status(400).json({ error: 'Cantidad inicial inválida' });
        }
        if (cantidad_inicial > 0) iniciales.push({ helado_id, cantidad_inicial });
    }
    if (!iniciales.length) return res.status(400).json({ error: 'Ingrese al menos una cantidad positiva' });
    const nuevaNota = new Nota({ vendedor_id, catalogo: iniciales, playa, clima, tipo, turno,
        creador: req.user.id, claveAlta: req.recibo.clave });
    const confirmacion = await guardar(nuevaNota, req);

    res.status(201).json({ ...sinHistorial(nuevaNota), confirmacion });
};

// Recargar el catálogo de una nota existente
export const RecargarCatalogo = async (req, res) => {
    const { recargas } = req.body;

    const nota = req.nota;

    if (!recargas || typeof recargas !== 'object' || Array.isArray(recargas)) {
        return res.status(400).json({ error: 'Recargas inválidas' });
    }
    const fallo = await comprobarProductos(Object.keys(recargas), nota.tipo);
    if (fallo) return res.status(fallo.codigo).json({ error: fallo.error });
    const productos = [];
    for (const [helado_id, cantidad] of Object.entries(recargas)) {
        if (!Number.isSafeInteger(cantidad) || cantidad < 0) {
            return res.status(400).json({ error: 'Cantidad de recarga inválida' });
        }
        if (cantidad === 0) continue;
        productos.push({ helado_id, cantidad });
        // Un producto incorporado por recarga no tiene cantidad inicial.
        if (!nota.catalogo.some(item => item.helado_id.equals(helado_id))) {
            nota.catalogo.push({ helado_id, cantidad_inicial: 0 });
        }
    }

    if (!productos.length) return res.status(400).json({ error: 'Ingrese una entrega positiva' });
    nota.recargas.push({ fecha: new Date(), productos });
    const confirmacion = await guardar(nota, req);
    res.status(200).json({ mensaje: 'Catálogo recargado exitosamente', nota: sinHistorial(nota), confirmacion });
};

// Editar una nota activa
export const EditarNotaActiva = async (req, res) => {
    const { vendedor_id, playa, clima, catalogoNuevosDatos, correcciones = [] } = req.body;

    const nota = req.nota;

    if (req.body.tipo !== undefined && req.body.tipo !== nota.tipo) {
        return res.status(409).json({ error: 'El tipo de la nota es inmutable' });
    }
    if (req.body.turno !== undefined) {
        if (!turnos.includes(req.body.turno)) return res.status(400).json({ error: 'Turno inválido' });
        nota.turno = req.body.turno;
    }
    // Las operaciones solo admiten correcciones de cantidad: ni reemplazo ni altas.
    if (req.body.recargas !== undefined || !Array.isArray(correcciones)
        || (Array.isArray(catalogoNuevosDatos) && catalogoNuevosDatos.some(item => item?.recargas !== undefined))) {
        return res.status(400).json({ error: 'Correcciones de recarga inválidas' });
    }
    const corregidas = new Set();
    for (const correccion of correcciones) {
        const { recarga_id, helado_id, cantidad } = correccion ?? {};
        const linea = nota.recargas.find(r => String(r._id) === recarga_id)
            ?.productos.find(p => String(p.helado_id) === helado_id);
        if (!linea || corregidas.has(linea) || !Number.isSafeInteger(cantidad) || cantidad < 0) {
            return res.status(400).json({ error: 'Corrección de recarga inválida' });
        }
        corregidas.add(linea);
        linea.cantidad = cantidad;
    }

    // Actualizar datos básicos
    nota.vendedor_id = vendedor_id || nota.vendedor_id;
    nota.playa = playa || nota.playa;
    nota.clima = clima || nota.clima;

    if (catalogoNuevosDatos !== undefined) {
        if (!Array.isArray(catalogoNuevosDatos)) return res.status(400).json({ error: 'Catálogo inválido' });
        const fallo = await comprobarProductos(catalogoNuevosDatos.map(item => item?.helado_id), nota.tipo);
        if (fallo) return res.status(fallo.codigo).json({ error: fallo.error });
        const entregados = new Set(nota.recargas.flatMap(r => r.productos.map(p => String(p.helado_id))));
        const catalogo = [];
        for (const { helado_id, cantidad_inicial } of catalogoNuevosDatos) {
            if (!Number.isSafeInteger(cantidad_inicial) || cantidad_inicial < 0) {
                return res.status(400).json({ error: 'Cantidad inválida' });
            }
            if (cantidad_inicial > 0 || entregados.has(String(helado_id).toLowerCase())) {
                const anterior = nota.catalogo.find(item => item.helado_id.equals(helado_id));
                catalogo.push({ _id: anterior?._id, helado_id, cantidad_inicial });
            }
        }
        const conservados = new Set(catalogo.map(item => String(item.helado_id).toLowerCase()));
        if ([...entregados].some(id => !conservados.has(id))) {
            return res.status(400).json({ error: 'No se puede quitar un producto con recargas registradas' });
        }
        nota.catalogo = catalogo;
    }

    const confirmacion = await guardar(nota, req);
    res.status(200).json({ mensaje: 'Nota activa actualizada exitosamente', nota: sinHistorial(nota), confirmacion });
};
