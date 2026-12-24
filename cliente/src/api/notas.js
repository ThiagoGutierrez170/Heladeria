// Lecturas que usan los formularios de notas, sobre la instancia Axios existente.
import api from '../utils/api';

export const leerNotaActiva = (id, vista) => api.get(`/nota/activas/${id}` + (vista ? `?vista=${vista}` : ''));
export const leerProductos = estado => api.get('/helado?estado=' + estado);
export const leerVendedores = () => api.get('/vendedor');
export const consultarOperacion = (clave, notaId) =>
    api.get('/nota/operaciones/' + clave, { params: notaId ? { notaId } : {} });
