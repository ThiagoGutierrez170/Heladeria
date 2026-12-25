// Cálculo del resumen de ventas. No consulta la base ni importa otros módulos.
export const ZONA = 'America/Asuncion';
export const DIAS = 7;
// Venta total, ganancia base (ingreso bruto) y ganancia real (ingreso bruto menos costo).
export const INDICADORES = ['ventas', 'ingresoBruto', 'gananciaNegocio'];

const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });

// Día calendario de Paraguay, como AAAA-MM-DD.
export const diaDe = fecha => formatoDia.format(new Date(fecha));

// Los últimos 7 días calendario, del más antiguo a hoy.
export function ultimosDias(ahora = new Date()) {
    const hoy = Date.parse(diaDe(ahora) + 'T00:00:00Z');
    return Array.from({ length: DIAS }, (_, i) => new Date(hoy - (DIAS - 1 - i) * 86400000).toISOString().slice(0, 10));
}

const acumulado = () => ({
    notas: 0, unidades: 0, ventas: 0, ingresoBruto: 0, costo: 0, gananciaNegocio: 0, gananciaVendedores: 0,
});

/*
 * Solo cuentan las notas finalizadas. Cada venta usa la cantidad vendida vigente (ya descuenta devoluciones
 * y correcciones) y los precios guardados en el renglón al finalizar, nunca los del catálogo.
 * Cada nota cuenta el día en que se finalizó. Las cerradas antes de registrar esa fecha no se ubican en
 * ningún día: no se deduce de la apertura ni de la última modificación.
 */
export function resumirVentas(notas, ahora = new Date()) {
    const fechas = ultimosDias(ahora);
    const dias = new Map(fechas.map(fecha => [fecha, { fecha, ...acumulado() }]));
    const totales = acumulado();
    const porTipo = { helados: acumulado(), golosinas: acumulado() };
    const porTurno = { dia: acumulado(), noche: acumulado() };
    const productos = new Map();
    let renglonesSinPrecios = 0;

    for (const nota of notas) {
        if (nota.estado !== 'finalizado') continue;
        if (!nota.fechaFinalizacion) continue;
        const dia = dias.get(diaDe(nota.fechaFinalizacion));
        if (!dia) continue;
        const grupos = [totales, dia, porTipo[nota.tipo], porTurno[nota.turno]].filter(Boolean);
        grupos.forEach(grupo => { grupo.notas++; });

        for (const item of nota.catalogo) {
            const unidades = item.cantidad_vendida ?? 0;
            if (!unidades) continue;
            grupos.forEach(grupo => { grupo.unidades += unidades; });

            const id = String(item.helado_id);
            const producto = productos.get(id) ?? { id, nombre: '', unidades: 0, ventas: 0 };
            producto.unidades += unidades;
            if (item.nombre) producto.nombre = item.nombre;
            productos.set(id, producto);

            // Sin los tres precios guardados no hay importe confiable: se avisa en lugar de suponer cero.
            if ([item.costo, item.precioBase, item.precioVenta].some(precio => precio == null)) {
                renglonesSinPrecios++;
                continue;
            }
            const ventas = unidades * item.precioVenta;
            const ingresoBruto = unidades * item.precioBase;
            const costo = unidades * item.costo;
            producto.ventas += ventas;
            for (const grupo of grupos) {
                grupo.ventas += ventas;
                grupo.ingresoBruto += ingresoBruto;
                grupo.costo += costo;
                grupo.gananciaNegocio += ingresoBruto - costo;
                grupo.gananciaVendedores += ventas - ingresoBruto;
            }
        }
    }

    const lista = [...dias.values()];
    const indicadores = Object.fromEntries(INDICADORES.map(clave => {
        // Entre días empatados queda el más reciente.
        const mejor = lista.reduce((elegido, dia) =>
            dia[clave] > 0 && dia[clave] >= (elegido?.[clave] ?? 0) ? dia : elegido, null);
        return [clave, {
            total: totales[clave],
            // Sobre los 7 días, también los que no tuvieron ventas.
            promedioDiario: Math.round(totales[clave] / DIAS),
            mejorDia: mejor && { fecha: mejor.fecha, importe: mejor[clave] },
        }];
    }));

    return {
        zona: ZONA,
        desde: fechas[0],
        hasta: fechas.at(-1),
        totales,
        indicadores,
        dias: lista,
        productos: [...productos.values()]
            .sort((a, b) => b.unidades - a.unidades || a.nombre.localeCompare(b.nombre, 'es'))
            .slice(0, 5),
        porTipo,
        porTurno,
        renglonesSinPrecios,
    };
}
