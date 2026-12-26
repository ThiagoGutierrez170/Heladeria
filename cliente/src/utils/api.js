import axios from 'axios';
import { apiBaseUrl } from './apiBaseUrl.js';

const baseURL = apiBaseUrl(import.meta.env.VITE_API_URL, import.meta.env.PROD);
const api = axios.create({ baseURL, adapter: 'fetch', fetchOptions: { redirect: 'error' } });
export const eventoSesion = 'heladeria-sesion';
export const eventoAviso = 'heladeria-aviso';

let tokenVerificado;
export function habilitarPeticiones(token) {
  tokenVerificado = token;
}

export function actualizarToken(token) {
  localStorage.removeItem('rol');
  localStorage.removeItem('cierrePendiente');
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
  window.dispatchEvent(new window.Event(eventoSesion));
}

function avisar(mensaje) {
  window.dispatchEvent(new window.CustomEvent(eventoAviso, { detail: mensaje }));
}

export function expirar(token) {
  if (token && token === localStorage.getItem('token')) {
    actualizarToken(null);
    avisar('La sesión ha expirado. Inicie sesión nuevamente.');
  }
}

api.interceptors.request.use(config => {
  const base = new URL(baseURL, window.location.origin);
  const destino = new URL(api.getUri(config), window.location.origin);
  if (config.baseURL !== baseURL || destino.origin !== base.origin ||
      !destino.pathname.startsWith(base.pathname + '/') || destino.username || destino.password) {
    throw new Error('Destino de API no autorizado.');
  }
  config.baseURL = base.href;
  const token = localStorage.getItem('token');
  const sesion = ['/sesiones/login', '/sesiones/verificar-sesion', '/sesiones/logout'].includes(config.url);
  if (!sesion && (!token || token !== tokenVerificado || localStorage.getItem('cierrePendiente'))) {
    throw new Error('Se requiere verificar la sesión.');
  }
  config.headers.delete('Authorization');
  if (token && config.url !== '/sesiones/login') config.headers.set('Authorization', 'Bearer ' + token);
  return config;
}, error => { throw error; }, { synchronous: true });

api.interceptors.response.use(response => response, fallo => {
  const estado = fallo.response?.status;
  const bearer = fallo.config?.headers?.get('Authorization');
  if (bearer && bearer === 'Bearer ' + localStorage.getItem('token')) {
    if (estado === 401) expirar(bearer.slice(7));
    else if (estado === 403) avisar('Acceso prohibido para esta operación.');
    else if (!estado || estado === 503) avisar('No se pudo conectar con el servicio. Puede reintentar.');
  }
  // Los componentes solo necesitan el estado y los datos públicos del error.
  const error = new Error(estado ? 'Solicitud rechazada (' + estado + ')' : 'No se pudo conectar con el servicio.');
  if (estado) error.response = { status: estado, data: fallo.response.data };
  return Promise.reject(error);
});

export default api;
