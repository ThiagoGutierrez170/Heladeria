// Reglas de cantidades y liquidación. No consultan la base.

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

// Los importes salen de los precios guardados en el renglón, nunca del maestro.
export const importe = (cantidad, precio) => precio == null ? null : cantidad * precio;
