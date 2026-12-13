import { useEffect, useState, useSyncExternalStore } from 'react';
import api, { actualizarToken, eventoSesion, expirar, habilitarPeticiones } from './api';

function suscribir(notificar) {
  window.addEventListener('storage', notificar);
  window.addEventListener(eventoSesion, notificar);
  return () => {
    window.removeEventListener('storage', notificar);
    window.removeEventListener(eventoSesion, notificar);
  };
}

export function iniciarCierre() {
  localStorage.setItem('cierrePendiente', '1');
  window.dispatchEvent(new window.Event(eventoSesion));
}

const leerToken = () => localStorage.getItem('token');
const leerCierre = () => Boolean(localStorage.getItem('cierrePendiente'));

export function useSesion() {
  const token = useSyncExternalStore(suscribir, leerToken, leerToken);
  const cerrando = useSyncExternalStore(suscribir, leerCierre, leerCierre);
  const [resultado, guardar] = useState(null);
  const [intento, reintentar] = useState(0);

  useEffect(() => {
    localStorage.removeItem('rol');
    const alRestaurar = evento => { if (evento.persisted) reintentar(n => n + 1); };
    window.addEventListener('pageshow', alRestaurar);
    return () => window.removeEventListener('pageshow', alRestaurar);
  }, []);

  useEffect(() => {
    if (!token) { guardar(null); return; }
    let vigente = true;
    let reloj;
    async function comprobar() {
      try {
        if (cerrando) {
          await api.post('/sesiones/logout');
          if (vigente && token === leerToken()) actualizarToken(null);
          return;
        }
        const { data } = await api.get('/sesiones/verificar-sesion');
        if (!vigente || token !== leerToken() || leerCierre()) return;
        const rol = data.usuario?.rol;
        if (!['administrador', 'usuario', 'supervisor'].includes(rol)) throw Error();
        // El servidor ya verificó la firma. exp solo programa el bloqueo de la pantalla.
        const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        const restante = claims.exp * 1000 - Date.now();
        if (!Number.isFinite(restante) || restante <= 0) { expirar(token); return; }
        reloj = setTimeout(() => expirar(token), restante);
        habilitarPeticiones(token);
        guardar({ token, rol, intento, cerrando });
      } catch {
        if (vigente && token === leerToken()) guardar({ token, error: true, intento, cerrando });
      }
    }
    comprobar();
    return () => { vigente = false; clearTimeout(reloj); habilitarPeticiones(null); };
  }, [token, cerrando, intento]);
  const actual = resultado?.token === token && resultado.intento === intento && resultado.cerrando === cerrando;
  return { token, cerrando, rol: actual ? resultado.rol : null, error: actual && resultado.error,
    reintentar: () => reintentar(n => n + 1) };
}
