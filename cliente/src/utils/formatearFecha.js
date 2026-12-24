// Fecha y hora local de una recarga.
export const formatearFecha = fecha => new Date(fecha).toLocaleString('es-PY', { dateStyle: 'short', timeStyle: 'short' });
