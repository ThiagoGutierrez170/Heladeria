// Borradores y envíos sin confirmar en localStorage, separados por usuario, operación y nota.
// Nunca guardan el token ni credenciales. Cada acceso tolera un almacenamiento bloqueado o lleno.
export const VIGENCIA = 7 * 24 * 60 * 60 * 1000;
const VERSION = 1;
const prefijoBorrador = 'heladeria:borrador:';

// El servidor verifica identidad y permisos. El ID local solo separa claves por titular.
export function titular() {
    const payload = localStorage.getItem('token').split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).id;
}

export const claveBorrador = (usuario, operacion, id) => prefijoBorrador + usuario + ':' + operacion + ':' + (id ?? 'nueva');
export const claveEnvio = (usuario, ruta) => 'heladeria:envio:' + usuario + ':' + ruta;

// Texto estable: el orden de las claves no convierte dos formularios iguales en distintos.
export const firma = valor => JSON.stringify(valor, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);

export const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

export function quitar(clave) {
    try {
        localStorage.removeItem(clave);
    } catch { /* sin almacenamiento no queda nada que quitar */ }
}

export function escribir(clave, registro) {
    try {
        localStorage.setItem(clave, JSON.stringify({ ...registro, version: VERSION }));
        return true;
    } catch {
        return false;
    }
}

export function leer(clave) {
    try {
        const registro = JSON.parse(localStorage.getItem(clave));
        if (registro && registro.version !== VERSION) throw new Error();
        return registro;
    } catch {
        quitar(clave);
        return null;
    }
}

// Borra lo vencido desde su última modificación, salvo que tenga un envío sin resolver.
export function purgar(ahora = Date.now()) {
    let claves;
    try {
        claves = Object.keys(localStorage).filter(clave => clave.startsWith(prefijoBorrador));
    } catch {
        return;
    }
    for (const clave of claves) {
        const registro = leer(clave);
        const usuario = clave.slice(prefijoBorrador.length).split(':')[0];
        if (registro && ahora - registro.actualizado > VIGENCIA && !leer(claveEnvio(usuario, registro.ruta))) quitar(clave);
    }
}
