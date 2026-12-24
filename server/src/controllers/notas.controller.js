import { guardar, entregadas, recargado, sinHistorial } from './operaciones-nota.js';
import Nota, { turnos } from "../models/nota.models.js";
import Helado, { tiposProducto } from "../models/helado.models.js";
import mongoose from 'mongoose';

async function comprobarProductos(ids, tipo) {
    if (!ids.every(id => mongoose.isObjectIdOrHexString(id))) {
        return { codigo: 400, error: 'ID de producto inválido' };
    }
    const unicos = [...new Set(ids.map(id => String(id).toLowerCase()))];
    if (unicos.length !== ids.length) return { codigo: 400, error: 'Producto repetido' };
    const productos = await Helado.find({ _id: { $in: unicos } }, 'tipo');
    if (productos.length !== unicos.length) return { codigo: 404, error: 'Producto no encontrado' };
    if (!tiposProducto.includes(tipo) || productos.some(p => p.tipo !== tipo)) {
        return { codigo: 400, error: 'El producto no corresponde al tipo de la nota' };
    }
}

// Crear una nueva nota
const Crear = async (req, res) => {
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

// Lista de notas activas (solo información)
const ListaNotasActivas = async (req, res) => {
    try {
        const notasActivas = await Nota.find({ estado: 'activo' }).populate('vendedor_id', 'nombre apellido');
        res.status(200).json(notasActivas.map(sinHistorial));
    } catch {
        res.status(500).json({ error: 'Error al obtener notas activas', detalle: 'No se pudo completar la operación.' });
    }
};

// Obtener una nota activa específica
const TraerNotaActiva = async (req, res) => {
    try {
        const { id } = req.params;

        // Obtén la nota activa junto con los detalles del catálogo
        const notaActiva = await Nota.findOne({ _id: id, estado: 'activo' })
            .populate('vendedor_id', 'nombre apellido')
            .populate('catalogo.helado_id', 'nombre imagen'); // Asegura que los helados están poblados

        if (!notaActiva) {
            return res.status(404).json({ error: 'Nota activa no encontrada' });
        }

        const catalogo = notaActiva.catalogo.map((item) => {
            const totalRecargado = recargado(notaActiva, item);
            return {
                helado_id: item.helado_id,
                cantidad_inicial: item.cantidad_inicial,
                totalRecargado,
                cantidadTotal: item.cantidad_inicial + totalRecargado,
            };
        });
        // Recargar y finalizar trabajan solo con acumulados.
        const conHistorial = ['detalle', 'edicion'].includes(req.query.vista);

        res.status(200).json({
            ...(conHistorial ? notaActiva.toObject() : sinHistorial(notaActiva)),
            revision: notaActiva.__v,
            catalogo,
        });
    } catch {

        res.status(500).json({ error: 'Error al obtener la nota activa', detalle: 'No se pudo completar la operación.' });
    }
};

// Recargar el catálogo de una nota existente
const RecargarCatalogo = async (req, res) => {
    const { id } = req.params;
    const { recargas } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'ID de nota inválido' });
    }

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
const EditarNotaActiva = async (req, res) => {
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

// Lista de notas finalizadas (información y cálculos de ganancias base total)
// Lista de notas finalizadas (usando cantidad vendida para calcular la ganancia base total)
const ListaNotasFinalizada = async (req, res) => {
    try {
        // 1. Obtener parámetros de la query
        const { page = 1, limit = 20, playa, startDate, endDate } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // 2. Construir el objeto de búsqueda (Query Dinámica)
        let query = { estado: 'finalizado' };

        // Filtro por Playa
        if (playa && playa.trim() !== "") {
            query.playa = playa;
        }

        // Filtro por Rango de Fechas
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) {
                query.createdAt.$gte = new Date(startDate); // Desde las 00:00:00 de esa fecha
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999); // Hasta el último milisegundo de ese día
                query.createdAt.$lte = end;
            }
        }

        // 3. Ejecutar la consulta con el objeto 'query' dinámico
        const notasFinalizadas = await Nota.find(query)
            .populate('vendedor_id', 'nombre apellido')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // 4. Obtener el total basado en la MISMA query (importante para la paginación)
        const totalNotas = await Nota.countDocuments(query);

        const notasConGanancias = notasFinalizadas.map(nota => {
            return {
                _id: nota._id,
                vendedor_id: nota.vendedor_id,
                playa: nota.playa,
                clima: nota.clima,
                createdAt: nota.createdAt,
                gananciaBaseTotal: nota.totalBase, 
            };
        });

        res.status(200).json({
            notas: notasConGanancias,
            totalRecords: totalNotas,
            totalPages: Math.ceil(totalNotas / parseInt(limit)),
            currentPage: parseInt(page)
        });
    } catch {
        res.status(500).json({ error: 'Error al obtener notas finalizadas', detalle: 'No se pudo completar la operación.' });
    }
};

const ListaNotasSupervisor = async (req, res) => {
    try {
        const { page = 1, limit = 20, playa, startDate, endDate } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Filtro base: solo notas finalizadas
        let query = { estado: 'finalizado' };

        // Filtro por Playa
        if (playa && playa !== "") {
            query.playa = playa;
        }

        // Filtro por Rango de Fechas
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999); // Incluir todo el día final
                query.createdAt.$lte = end;
            }
        }

        const notasFinalizadas = await Nota.find(query)
            .select('vendedor_id playa createdAt totalVenta')
            .populate('vendedor_id', 'nombre apellido')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const totalNotas = await Nota.countDocuments(query);

        const notasParaSupervisor = notasFinalizadas.map(nota => ({
            _id: nota._id,
            vendedor_id: nota.vendedor_id, // Para que el frontend acceda a nombre/apellido
            playa: nota.playa,
            createdAt: nota.createdAt,
            recaudacionTotal: nota.totalVenta 
        }));

        res.status(200).json({
            notas: notasParaSupervisor,
            totalRecords: totalNotas,
            totalPages: Math.ceil(totalNotas / parseInt(limit)),
            currentPage: parseInt(page)
        });
    } catch {
        res.status(500).json({ error: 'Error al obtener listado' });
    }
};

const TraerFactura = async (req, res) => {
    try {
        const { id } = req.params;

        // Encuentra la nota por ID y popula el vendedor y el catálogo
        const nota = await Nota.findById(id)
            .populate('vendedor_id', 'nombre apellido') 
            .populate('catalogo.helado_id', 'nombre precioBase imagen'); 

        if (!nota || nota.estado !== 'finalizado') {
            return res.status(404).json({ error: 'Nota finalizada no encontrada' });
        }

        let calculoTotalEnVivo = 0; // Variable para recalcular el total

        // Crea el detalle de la factura calculando la ganancia base
        const detallesFactura = nota.catalogo.map(item => {
            // Protección por si se borró el helado
            if (!item.helado_id) return null;

            const cantidadTotal = entregadas(nota, item);
            const cantidadVendida = item.cantidad_vendida;
            
            // Usamos el precio guardado en el item si existe, si no el del helado actual
            const precioUnitario = item.precio || item.helado_id.precioBase;
            const gananciaItem = cantidadVendida * precioUnitario;

            calculoTotalEnVivo += gananciaItem; // Sumamos al total global

            return {
                imagen: item.helado_id.imagen, 
                nombre: item.helado_id.nombre,
                cantidadTotal,
                cantidadVendida,
                gananciaBase: gananciaItem
            };
        }).filter(item => item !== null);

        // Usamos el cálculo en vivo si el guardado en BD es 0 o inconsistente
        // Esto soluciona el error visual del "0"
        const gananciaTotalBase = (nota.totalBase > 0) ? nota.totalBase : calculoTotalEnVivo;

        res.status(200).json({
            detallesFactura,
            gananciaTotalBase, // Ahora enviamos el valor asegurado
            vendedor: nota.vendedor_id ? { nombre: nota.vendedor_id.nombre, apellido: nota.vendedor_id.apellido } : null,
            playa: nota.playa,
            clima: nota.clima,
            createdAt: nota.createdAt 
        });
    } catch {

        res.status(500).json({ error: 'Error al generar la factura', detalle: 'No se pudo completar la operación.' });
    }
};

// Controlador corregido: DetalleNota
const DetalleNota = async (req, res) => {
    try {
        const { id } = req.params;
        const nota = await Nota.findById(id)
            .populate('catalogo.helado_id')
            .populate('vendedor_id', 'nombre apellido');

        if (!nota || nota.estado !== 'finalizado') {
            return res.status(404).json({ error: 'Nota finalizada no encontrada' });
        }

        const detallesGanancias = nota.catalogo.map(item => {
            // Protección por si se borró el helado
            if (!item.helado_id) return null;

            const subtotalReal = item.subtotal > 0 
                ? item.subtotal 
                : (item.cantidad_vendida * (item.precio || item.helado_id.precioBase));

            return {
                // CORRECCIÓN AQUÍ: Solo enviamos el ID como texto, no el objeto entero
                helado_id: item.helado_id._id, 
                
                nombre: item.helado_id.nombre,
                imagen: item.helado_id.imagen,
                cantidadInicial: item.cantidad_inicial,
                totalRecargado: recargado(nota, item),
                cantidadOriginal: entregadas(nota, item),
                cantidadVendida: item.cantidad_vendida,
                
                precioUnitario: item.precio || item.helado_id.precioBase,
                subtotal: subtotalReal,

                gananciaMinima: item.cantidad_vendida * item.helado_id.costo,
                gananciaBase: item.cantidad_vendida * item.helado_id.precioBase,
                gananciaTotal: item.cantidad_vendida * item.helado_id.precioVenta
            };
        }).filter(item => item !== null); // Filtramos nulos

        res.status(200).json({
            revision: nota.__v,
            detallesGanancias,
            recargas: nota.recargas,
            gananciaMinima: nota.totalCosto,
            gananciaBase: nota.totalBase,    
            gananciaTotal: nota.totalVenta,
            vendedor_id: nota.vendedor_id ? { nombre: nota.vendedor_id.nombre, apellido: nota.vendedor_id.apellido } : null,
            playa: nota.playa,
            clima: nota.clima,
            fecha: nota.createdAt
        });
    } catch {

        res.status(500).json({ error: 'Error al obtener el detalle de la nota', detalle: 'No se pudo completar la operación.' });
    }
};

const getDetalleNotaSupervisor = async (req, res) => {
    try {
        const { id } = req.params;
        const nota = await Nota.findOne({ _id: id, estado: 'finalizado' })
            .select('vendedor_id playa clima createdAt totalVenta catalogo.helado_id catalogo.cantidad_vendida')
            .populate('vendedor_id', 'nombre apellido')
            .populate('catalogo.helado_id', 'nombre imagen');

        if (!nota) return res.status(404).json({ error: "Nota no encontrada" });

        // Mapeamos solo los datos permitidos para supervisores
        const detallesVenta = nota.catalogo.map(item => ({
            nombre: item.helado_id.nombre,
            imagen: item.helado_id.imagen,
            cantidadVendida: item.cantidad_vendida,
            // El esquema conserva el total de venta histórico solo a nivel de nota.
            subtotalVenta: null
        }));

        res.json({
            vendedor: nota.vendedor_id,
            playa: nota.playa,
            clima: nota.clima,
            fecha: nota.createdAt,
            detallesVenta,
            totalGeneralVenta: nota.totalVenta // Solo el total final de ventas
        });
    } catch {
        res.status(500).json({ error: "Error al obtener detalle para supervisor" });
    }
};

// Eliminar una nota
// Finalizar una nota activa
const FinalizarNota = async (req, res) => {
    const { devoluciones } = req.body; // Cantidad devuelta para cada helado
    const nota = req.nota;

    if (!devoluciones || typeof devoluciones !== 'object' || Array.isArray(devoluciones)
        || Object.keys(devoluciones).some(id => !nota.catalogo.some(item => String(item.helado_id) === id))) {
        return res.status(400).json({ error: 'Devoluciones inválidas' });
    }
    let acumTotalCosto = 0;
    let acumTotalBase = 0;
    let acumTotalVenta = 0;

    // Procesa cada item en el catálogo de la nota
    for (let item of nota.catalogo) {
        const heladoId = item.helado_id.toString();
        const cantidadDevuelta = Object.hasOwn(devoluciones, heladoId) ? devoluciones[heladoId] : 0; // Devolución del frontend para este helado

        // Calcula cantidad total disponible (inicial + recargas)
        const cantidadTotal = entregadas(nota, item);

        // Asegúrate de que la cantidad devuelta no exceda la cantidad total
        if (!Number.isSafeInteger(cantidadDevuelta) || cantidadDevuelta < 0 || cantidadDevuelta > cantidadTotal) {
            return res.status(400).json({ error: `La cantidad devuelta para el helado ${heladoId} debe ser un entero entre 0 y ${cantidadTotal}` });
        }

        // Calcula y asigna cantidad vendida
        item.cantidad_devuelta = cantidadDevuelta;
        item.cantidad_vendida = cantidadTotal - cantidadDevuelta;

        const helado = await Helado.findById(heladoId);
        if (!helado) return res.status(404).json({ error: 'Producto no encontrado' });
        if (![helado.precioBase, helado.costo, helado.precioVenta].every(Number.isFinite)) {
            return res.status(400).json({ error: 'Faltan precios válidos para liquidar el producto' });
        }
        const vendida = item.cantidad_vendida;
        item.precio = helado.precioBase;
        item.subtotal = vendida * helado.precioBase;
        acumTotalCosto += vendida * helado.costo;
        acumTotalBase += vendida * helado.precioBase;
        acumTotalVenta += vendida * helado.precioVenta;
    }

    // Actualiza los totales en la nota
    nota.totalCosto = acumTotalCosto;
    nota.totalBase = acumTotalBase;
    nota.totalVenta = acumTotalVenta;

    // Cambia el estado de la nota a 'finalizado'
    nota.estado = 'finalizado';
    const confirmacion = await guardar(nota, req);

    res.status(200).json({ message: 'Nota finalizada correctamente', confirmacion });
};

// Editar una nota finalizada
const EditarFinalizado = async (req, res) => {
    const { heladoId, cantidadVendida } = req.body;

    if (!heladoId || cantidadVendida === undefined) {
        return res.status(400).json({ error: 'heladoId y cantidadVendida son requeridos' });
    }

    // Validación básica
    if (!Number.isSafeInteger(cantidadVendida) || cantidadVendida < 0) {
        return res.status(400).json({ error: 'La cantidad vendida debe ser un número positivo' });
    }

    const nota = req.nota;

    // Buscamos el ítem específico
    const itemAModificar = nota.catalogo.find(h => h.helado_id.toString() === heladoId);
    if (!itemAModificar) {
        return res.status(404).json({ error: 'Helado no encontrado en la nota' });
    }

    if (cantidadVendida > entregadas(nota, itemAModificar)) {
        return res.status(400).json({ error: 'La cantidad vendida no puede ser mayor que la cantidad entregada' });
    }

    // 1. Actualizamos la cantidad
    itemAModificar.cantidad_vendida = cantidadVendida;
    itemAModificar.cantidad_devuelta = entregadas(nota, itemAModificar) - cantidadVendida;

    let nuevoTotalCosto = 0;
    let nuevoTotalBase = 0;
    let nuevoTotalVenta = 0;
    for (const item of nota.catalogo) {
        const producto = await Helado.findById(item.helado_id);
        if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
        if (![producto.precioBase, producto.costo, producto.precioVenta].every(Number.isFinite)) {
            return res.status(400).json({ error: 'Faltan precios válidos para liquidar el producto' });
        }
        if (item === itemAModificar) {
            item.precio = item.precio || producto.precioBase;
            item.subtotal = cantidadVendida * item.precio;
        }
        nuevoTotalCosto += item.cantidad_vendida * producto.costo;
        nuevoTotalBase += item.precio > 0 ? item.subtotal : item.cantidad_vendida * producto.precioBase;
        nuevoTotalVenta += item.cantidad_vendida * producto.precioVenta;
    }
    nota.totalCosto = nuevoTotalCosto;
    nota.totalBase = nuevoTotalBase;
    nota.totalVenta = nuevoTotalVenta;

    const confirmacion = await guardar(nota, req);

    res.status(200).json({ mensaje: 'Nota actualizada correctamente', nota: sinHistorial(nota), confirmacion });
};
/*
const MigrarNotasViejas = async (req, res) => {
    try {
        const notas = await Nota.find({ estado: 'finalizado' }).populate('catalogo.helado_id');
        
        let actualizadas = 0;

        for (let nota of notas) {
            // OPCIONAL: Si quieres forzar la actualización aunque ya tenga totales, 
            // comenta la línea del 'continue'. Si solo quieres arreglar las que están en 0, déjala.
            // if (nota.totalBase > 0) continue; 

            console.log(`Procesando nota ID: ${nota._id}`);

            let costoGlobal = 0;
            let baseGlobal = 0;
            let ventaGlobal = 0;

            // 2. Iteramos sobre cada helado dentro de la nota (el catálogo)
            // Usamos un bucle for clásico o for..of para poder modificar el objeto 'item'
            for (let item of nota.catalogo) {
                
                // Verificamos que el helado exista y que el populate haya funcionado
                if (item.helado_id) {
                    const cantidad = item.cantidad_vendida;
                    
                    // Obtenemos los precios de referencia del producto (Helado)
                    const pCosto = item.helado_id.costo || 0;
                    const pBase = item.helado_id.precioBase || 0;     // Usamos Precio Base como referencia
                    const pVenta = item.helado_id.precioVenta || 0;

                    // --- ACTUALIZAMOS EL ITEM INDIVIDUAL (LO QUE PEDISTE) ---
                    // Guardamos el precio unitario en el detalle
                    item.precio = pBase; 
                    // Guardamos el subtotal individual
                    item.subtotal = cantidad * pBase; 

                    // --- SUMAMOS A LOS TOTALES GENERALES ---
                    costoGlobal += cantidad * pCosto;
                    baseGlobal += cantidad * pBase;   // Sumamos al total de la nota
                    ventaGlobal += cantidad * pVenta;
                }
            }

            // 3. Asignamos los nuevos acumulados a la Nota principal
            nota.totalCosto = costoGlobal;
            nota.totalBase = baseGlobal;
            nota.totalVenta = ventaGlobal;

            // Guardamos la nota completa (esto guarda los cambios en catalogo y en los totales)
            await nota.save();
            actualizadas++;
        }

        res.json({ 
            mensaje: 'Migración detallada completada con éxito', 
            notas_procesadas: notas.length, 
            notas_actualizadas: actualizadas 
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error en migración' });
    }
};*/

/*
const MigrarTurnoYClima = async (req, res) => {
    try {
        // 1. Actualizar todas las notas: poner turno 'Dia' y borrar clima
        const resultado = await Nota.updateMany(
            {}, // Filtro vacío para afectar a TODAS las notas
            { 
                $set: { turno: 'Dia' },     // Agrega el campo turno
                $unset: { clima: "" }       // Elimina el campo clima
            }
        );

        res.json({ 
            mensaje: 'Migración de turno y clima completada', 
            notas_modificadas: resultado.modifiedCount 
        });

    } catch (error) {
        console.error("Error en la migración:", error);
        res.status(500).json({ error: 'Error interno durante la migración' });
    }
};*/

export default {
    Crear,
    ListaNotasActivas,
    TraerNotaActiva,
    RecargarCatalogo,
    EditarNotaActiva,
    ListaNotasFinalizada,
    ListaNotasSupervisor,
    TraerFactura,
    DetalleNota,
    getDetalleNotaSupervisor,
    FinalizarNota,
    EditarFinalizado,
    //MigrarNotasViejas
    //MigrarTurnoYClima
};
