// Regla comercial: guaraníes enteros con 0 <= costo <= precioBase <= precioVenta.
export const camposPrecio = ['costo', 'precioBase', 'precioVenta'];

// Devuelve el motivo del rechazo, o undefined si los tres precios son válidos.
// No convierte tipos: un texto, un vacío o un nulo nunca se interpretan como cero.
export function errorPrecios(origen) {
    const precios = camposPrecio.map(campo => origen?.[campo]);
    if (!precios.every(Number.isSafeInteger)) {
        return 'Costo, precio base y precio de venta son obligatorios y deben ser guaraníes enteros.';
    }
    if (precios.some(precio => precio < 0)) return 'Los precios no pueden ser negativos.';
    const [costo, precioBase, precioVenta] = precios;
    if (costo > precioBase || precioBase > precioVenta) {
        return 'Debe cumplirse: costo ≤ precio base ≤ precio de venta.';
    }
}
