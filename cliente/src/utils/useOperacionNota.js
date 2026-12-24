import { useRef } from 'react';
import api from './api';

// El servidor verifica identidad y permisos. El ID local solo separa claves por titular.
function titular() {
    const payload = localStorage.getItem('token').split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).id;
}

export function useOperacionNota(id) {
    const ocupado = useRef(false);
    const original = useRef(null);
    return async (ruta, datos, revision) => {
        const alta = ruta === '/nota';
        if (!alta && !Number.isSafeInteger(revision)) throw new Error('Vuelva a abrir la nota para obtener su revisión.');
        if (ocupado.current) throw new Error('Hay una confirmación en curso.');
        ocupado.current = true;
        try {
            const almacen = window.sessionStorage;
            const destino = 'nota-pendiente/' + titular() + ruta;
            const cuerpo = alta ? datos : { ...datos, revision };
            const firma = JSON.stringify(cuerpo);
            let clave = almacen.getItem(destino);
            if (clave) {
                let respuesta;
                try {
                    respuesta = await api.get('/nota/operaciones/' + clave, { params: alta ? {} : { notaId: id } });
                } catch (error) {
                    if (error.response?.status !== 404) throw error;
                    if (alta) {
                        if (!window.confirm('No hay confirmación disponible. Verifique el listado y cualquier baja. ¿Ya lo comprobó y desea crear una nota nueva?')) {
                            throw new Error('Alta pendiente de conciliación. Se conserva la clave anterior.');
                        }
                        clave = null;
                    }
                }
                if (respuesta) {
                    almacen.removeItem(destino);
                    if (original.current !== firma) {
                        throw new Error('Se confirmó la operación anterior en la nota ' + respuesta.data.confirmacion.notaId
                            + '. Revise esa nota antes de enviar otros cambios.');
                    }
                    return respuesta;
                }
            }
            clave ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
            almacen.setItem(destino, clave);
            original.current = firma;
            try {
                const solicitud = { ...cuerpo, claveOperacion: clave };
                const respuesta = alta ? await api.post(ruta, solicitud) : await api.put(ruta, solicitud);
                almacen.removeItem(destino);
                return respuesta;
            } catch (error) {
                if ([400, 403, 404, 409, 422].includes(error.response?.status)) almacen.removeItem(destino);
                throw error;
            }
        } finally {
            ocupado.current = false;
        }
    };
}
