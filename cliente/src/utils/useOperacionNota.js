import { useRef } from 'react';
import { consultarOperacion } from '../api/notas';
import api from './api';
import { claveEnvio, escribir, leer, nuevoId, quitar, titular } from './borradores';

export function useOperacionNota(id) {
    const ocupado = useRef(false);
    // Respaldo mientras siga la página si el dispositivo no permite guardar.
    const memoria = useRef(new Map());
    // borrador: texto del formulario en el momento del envío, para saber si cambió después.
    return async (ruta, datos, revision, borrador) => {
        const alta = ruta === '/nota';
        if (!alta && !Number.isSafeInteger(revision)) throw new Error('Vuelva a abrir la nota para obtener su revisión.');
        if (ocupado.current) throw new Error('Hay una confirmación en curso.');
        ocupado.current = true;
        try {
            const destino = claveEnvio(titular(), ruta);
            const olvidar = () => { quitar(destino); memoria.current.delete(destino); };
            const cuerpo = alta ? datos : { ...datos, revision };
            const firma = JSON.stringify(cuerpo);
            let pendiente = leer(destino) ?? memoria.current.get(destino);
            if (pendiente) {
                let respuesta;
                try {
                    respuesta = await consultarOperacion(pendiente.clave, alta ? undefined : id);
                } catch (error) {
                    if (error.response?.status !== 404) throw error;
                    if (alta) {
                        if (!window.confirm('No hay confirmación disponible. Verifique el listado y cualquier baja. ¿Ya lo comprobó y desea crear una nota nueva?')) {
                            throw new Error('Alta pendiente de conciliación. Se conserva la clave anterior.');
                        }
                        pendiente = null;
                    }
                }
                if (respuesta) {
                    olvidar();
                    if (pendiente.firma !== firma) {
                        throw new Error('Se confirmó la operación anterior en la nota ' + respuesta.data.confirmacion.notaId
                            + '. Revise esa nota antes de enviar otros cambios.');
                    }
                    return respuesta;
                }
            }
            const envio = { clave: pendiente?.clave ?? nuevoId(), firma, borrador };
            memoria.current.set(destino, envio);
            escribir(destino, envio);
            try {
                const solicitud = { ...cuerpo, claveOperacion: envio.clave };
                const respuesta = alta ? await api.post(ruta, solicitud) : await api.put(ruta, solicitud);
                olvidar();
                return respuesta;
            } catch (error) {
                if ([400, 403, 404, 409, 422].includes(error.response?.status)) olvidar();
                throw error;
            }
        } finally {
            ocupado.current = false;
        }
    };
}
