import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import Nota from '../models/nota.models.js';
import { errorPrecios } from '../models/precios.js';

const claveValida = clave => typeof clave === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(clave);
const conflicto = res => res.status(409).json({ error: 'La nota cambió. Vuelva a abrirla antes de confirmar.' });
const ausente = res => res.status(404).json({ error: 'Nota u operación no encontrada' });

function normalizar(valor) {
    if (Array.isArray(valor)) return valor.map(normalizar);
    if (valor && typeof valor === 'object') {
        return Object.fromEntries(Object.keys(valor).sort().map(k => [k, normalizar(valor[k])]));
    }
    return valor;
}

function buscarRecibo(nota, actor, clave) {
    return nota?.recibos?.find(r => r.actor === actor && r.clave === clave);
}

function confirmacion(nota, recibo) {
    return { notaId: nota._id, claveOperacion: recibo.clave, operacion: recibo.clase, revision: recibo.revision };
}

function repetir(res, nota, recibo, esperado) {
    if (recibo.clase !== esperado.clase || recibo.huella !== esperado.huella) {
        return res.status(409).json({ error: 'La clave ya confirmó una solicitud distinta' });
    }
    return res.json({ confirmacion: confirmacion(nota, recibo) });
}

// El historial solo viaja en los detalles autorizados y en la edición.
export function sinHistorial(nota) {
    const { recargas, ...publica } = nota.toObject();
    return publica;
}

export function recargado(nota, item) {
    const id = String(item.helado_id?._id ?? item.helado_id);
    return nota.recargas.flatMap(r => r.productos)
        .reduce((total, p) => String(p.helado_id) === id ? total + p.cantidad : total, 0);
}

export function entregadas(nota, item) {
    return item.cantidad_inicial + recargado(nota, item);
}

// Calcula subtotales y totales solo con las cantidades y los precios del renglón.
export function liquidar(nota) {
    let costo = 0;
    let base = 0;
    let venta = 0;
    for (const item of nota.catalogo) {
        item.subtotal = item.cantidad_vendida * item.precioBase;
        costo += item.cantidad_vendida * item.costo;
        base += item.subtotal;
        venta += item.cantidad_vendida * item.precioVenta;
    }
    nota.totalCosto = costo;
    nota.totalBase = base;
    nota.totalVenta = venta;
}

export async function guardar(nota, req) {
    for (const item of nota.catalogo) {
        if (nota.estado === 'finalizado') {
            const total = entregadas(nota, item);
            const vendidas = item.cantidad_vendida;
            if (!Number.isSafeInteger(vendidas) || vendidas < 0 || vendidas > total
                || (item.cantidad_devuelta !== undefined && item.cantidad_devuelta !== total - vendidas)) {
                throw new RangeError('Cantidades de cierre incoherentes');
            }
            if (!item.nombre || errorPrecios(item)) throw new RangeError('Datos comerciales de cierre inválidos');
        }
        if (![item.cantidad_inicial, entregadas(nota, item)].every(n => Number.isSafeInteger(n) && n >= 0)) {
            throw new RangeError('Cantidad fuera de rango');
        }
    }
    if (!nota.recargas.every(r => r.productos.every(p => Number.isSafeInteger(p.cantidad) && p.cantidad >= 0))) {
        throw new RangeError('Cantidad fuera de rango');
    }
    if (![nota.totalCosto, nota.totalBase, nota.totalVenta, ...nota.catalogo.map(i => i.subtotal)].every(Number.isSafeInteger)) {
        throw new RangeError('Importe fuera de rango');
    }
    nota.recibos.push(req.recibo);
    await nota.save();
    return confirmacion(nota, req.recibo);
}

export function operacionNota(clase, estado, ejecutar) {
    return async (req, res) => {
        const alta = clase === 'crear';
        const baja = clase === 'eliminar';
        const actor = req.user.id;
        const { claveOperacion: clave, revision, ...contenido } = req.body ?? {};
        if ((!baja && !claveValida(clave)) || (!alta && (!Number.isSafeInteger(revision) || revision < 0))) {
            return res.status(400).json({ error: 'Se requiere una clave de operación y la revisión observada de la nota' });
        }
        if (!alta && !mongoose.isObjectIdOrHexString(req.params.id)) return res.status(400).json({ error: 'ID inválido' });
        const filtro = alta ? { creador: actor, claveAlta: clave } : { _id: req.params.id };
        const leer = () => Nota.findOne(filtro).select('+recibos');
        try {
            const huella = createHash('sha256').update(JSON.stringify(normalizar({ revision, contenido }))).digest('hex');
            req.recibo = { actor, clave, clase, huella, revision: alta ? 0 : revision + 1 };
            if (alta) await Nota.init(); // Esperar el índice único antes de admitir altas.
            const nota = await leer();
            const previo = buscarRecibo(nota, actor, clave);
            if (previo && !baja) return repetir(res, nota, previo, req.recibo);
            if (!alta) {
                if (!nota || (estado && nota.estado !== estado)) return ausente(res);
                if (nota.__v !== revision) return conflicto(res);
                if (baja) {
                    const borrada = await Nota.findOneAndDelete({ _id: nota._id, __v: revision, estado: nota.estado });
                    if (borrada) return res.json({ mensaje: 'Nota eliminada con éxito', notaEliminada: sinHistorial(borrada) });
                    return await leer() ? conflicto(res) : ausente(res);
                }
                nota.$where = { estado };
            }
            req.nota = nota;
            return await ejecutar(req, res);
        } catch (error) {
            if (error.code === 11000 || ['VersionError', 'DocumentNotFoundError'].includes(error.name)) {
                try {
                    const actual = await leer();
                    const recibo = buscarRecibo(actual, actor, clave);
                    if (recibo) return repetir(res, actual, recibo, req.recibo);
                    return actual ? conflicto(res) : ausente(res);
                } catch { /* error de lectura, resultado incierto */ }
            }
            if (error instanceof RangeError || error.name === 'ValidationError' || error.name === 'CastError') {
                return res.status(400).json({ error: 'Datos de la nota inválidos' });
            }
            return res.status(500).json({ error: 'No se pudo confirmar la operación', detalle: 'No se pudo completar la operación.' });
        }
    };
}

export async function consultarOperacion(req, res) {
    const { clave } = req.params;
    const id = req.query.notaId;
    if (!claveValida(clave) || (id !== undefined && !mongoose.isObjectIdOrHexString(id))) {
        return res.status(400).json({ error: 'Consulta inválida' });
    }
    try {
        const actor = req.user.id;
        const nota = await Nota.findOne(id ? { _id: id } : { creador: actor, claveAlta: clave }).select('_id recibos');
        const recibo = buscarRecibo(nota, actor, clave);
        return recibo ? res.json({ confirmacion: confirmacion(nota, recibo) }) : ausente(res);
    } catch {
        return res.status(500).json({ error: 'No se pudo consultar la confirmación' });
    }
}
