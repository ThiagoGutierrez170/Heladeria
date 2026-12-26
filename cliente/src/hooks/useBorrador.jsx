// Guardado y recuperación de un formulario de nota. Guardar nunca envía nada al servidor.
//
// El formulario entrega `datos` (solo campos editables) y `aplicar(datos)` para reponerlos.
// Tras cargar el servidor llama a `iniciar(base, revision)`; hasta entonces no se escribe nada.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { consultarOperacion } from '../api/notas';
import {
    claveBorrador, claveEnvio, escribir, firma, leer, nuevoId, purgar, quitar, titular,
} from '../utils/borradores';
import { useOperacionNota } from '../utils/useOperacionNota';

const rutas = {
    crear: () => '/nota',
    editar: id => `/nota/activas/${id}`,
    recargar: id => `/nota/recargar/${id}`,
    cerrar: id => `/nota/activas/${id}/finalizar`,
};
// Mientras haya un conflicto sin resolver no se guarda ni se envía.
const conflictos = ['incompatible', 'noDisponible', 'pestana'];

export function useBorrador({ operacion, id, datos, aplicar }) {
    const enviarOperacion = useOperacionNota(id);
    const [usuario] = useState(titular);
    const ruta = rutas[operacion](id);
    const clave = claveBorrador(usuario, operacion, id);
    const envio = claveEnvio(usuario, ruta);

    const [estado, setEstado] = useState(null);
    const [incierto, setIncierto] = useState(() => Boolean(leer(envio)));
    const [sinAlmacen, setSinAlmacen] = useState(false);
    const [vuelta, setVuelta] = useState(0);
    const actual = firma(datos);
    const control = useRef({});
    const vivo = useRef({});
    vivo.current = { actual, aplicar, enviarOperacion };

    const acciones = useMemo(() => {
        control.current = { listo: false, sello: null };
        const c = control.current;
        const marcar = siguiente => {
            c.conflicto = conflictos.includes(siguiente?.tipo);
            setEstado(siguiente);
        };
        const reponer = texto => {
            c.ultimo = texto;
            vivo.current.aplicar(JSON.parse(texto));
        };

        function iniciar(base, revision, completo = () => true) {
            purgar();
            const guardado = leer(clave);
            Object.assign(c, { listo: true, base: firma(base), revision, sello: guardado?.sello ?? null });
            c.ultimo = c.base;
            if (!guardado) marcar(null);
            else if (guardado.revision !== revision) marcar({ tipo: 'incompatible' });
            else {
                reponer(firma(guardado.datos));
                marcar({ tipo: 'recuperado', fecha: guardado.actualizado, parcial: !completo(guardado.datos) });
            }
            setVuelta(n => n + 1);
        }

        // No se pudieron cargar los datos: el borrador se conserva sin aplicarlo.
        function fallo(error) {
            if (leer(clave)) marcar({ tipo: error.response?.status === 404 ? 'noDisponible' : 'pendiente' });
        }

        function guardar() {
            const texto = vivo.current.actual;
            if (!c.listo || c.conflicto || texto === c.ultimo) return;
            const guardado = leer(clave);
            if ((guardado?.sello ?? null) !== c.sello) {
                if (guardado && firma(guardado.datos) === texto) Object.assign(c, { sello: guardado.sello, ultimo: texto });
                else marcar({ tipo: 'pestana' });
                return;
            }
            c.ultimo = texto;
            if (texto === c.base) {
                quitar(clave);
                c.sello = null;
                marcar(null);
                return;
            }
            const sello = nuevoId();
            const escrito = escribir(clave, {
                sello, ruta, revision: c.revision, actualizado: Date.now(), datos: JSON.parse(texto),
            });
            setSinAlmacen(!escrito);
            if (escrito) {
                c.sello = sello;
                setEstado(previo => previo?.tipo === 'recuperado' ? previo : { tipo: 'guardado' });
            }
        }

        function otraPestana(evento) {
            if (!c.listo || c.conflicto || (evento.key !== null && evento.key !== clave)) return;
            const guardado = leer(clave);
            if ((guardado?.sello ?? null) === c.sello) return;
            if (guardado && firma(guardado.datos) === vivo.current.actual) c.sello = guardado.sello;
            else marcar({ tipo: 'pestana' });
        }

        function descartar() {
            if (!window.confirm('¿Descartar el borrador? Se perderá lo escrito.')) return;
            quitar(clave);
            c.sello = null;
            if (c.listo) reponer(c.base);
            marcar(null);
        }

        function usarOtraPestana() {
            const guardado = leer(clave);
            c.sello = guardado?.sello ?? null;
            if (guardado && guardado.revision !== c.revision) return marcar({ tipo: 'incompatible' });
            reponer(guardado ? firma(guardado.datos) : c.base);
            marcar(guardado ? { tipo: 'recuperado', fecha: guardado.actualizado } : null);
        }

        function conservarPantalla() {
            c.sello = leer(clave)?.sello ?? null;
            c.ultimo = null;
            marcar(null);
            setVuelta(n => n + 1);
        }

        // Solo consulta. Devuelve true si el envío pendiente ya se había confirmado.
        function comprobar() {
            c.comprobacion ??= (async () => {
                const pendiente = leer(envio);
                if (!pendiente) return false;
                try {
                    await consultarOperacion(pendiente.clave, id);
                } catch {
                    return false;
                }
                quitar(envio);
                setIncierto(false);
                const guardado = leer(clave);
                // Lo escrito después del envío se conserva.
                if (guardado && firma(guardado.datos) === pendiente.borrador) quitar(clave);
                return true;
            })();
            return c.comprobacion;
        }

        async function enviar(cuerpo, revision) {
            if (c.conflicto) throw new Error('Resuelva el aviso del borrador antes de enviar.');
            try {
                const respuesta = await vivo.current.enviarOperacion(ruta, cuerpo, revision, vivo.current.actual);
                c.listo = false;
                quitar(clave);
                marcar(null);
                setIncierto(false);
                return respuesta;
            } catch (error) {
                setIncierto(Boolean(leer(envio)));
                throw error;
            }
        }

        return { iniciar, fallo, guardar, otraPestana, descartar, usarOtraPestana, conservarPantalla, comprobar, enviar };
    }, [clave, envio, ruta, id]);

    useEffect(() => { acciones.guardar(); }, [acciones, actual, vuelta]);
    useEffect(() => {
        window.addEventListener('storage', acciones.otraPestana);
        return () => window.removeEventListener('storage', acciones.otraPestana);
    }, [acciones]);

    const boton = (texto, accion) => (
        <Button key={texto} color="inherit" size="small" onClick={accion} sx={{ minHeight: 44, px: 0.75 }}>{texto}</Button>
    );
    const descarte = boton('Descartar borrador', acciones.descartar);
    const mensajes = {
        guardado: ['success', 'Borrador guardado', [descarte]],
        recuperado: ['info', 'Borrador recuperado'
            + (estado?.fecha ? ' (guardado el ' + new Date(estado.fecha).toLocaleString('es-PY') + ')' : '')
            + '. Revise los datos antes de enviar.'
            + (estado?.parcial ? ' Parte de lo guardado ya no está disponible y se omitió.' : ''), [descarte]],
        incompatible: ['warning', 'La nota cambió desde que guardó este borrador. No se aplicó.', [descarte]],
        noDisponible: ['warning', 'La nota ya no está activa o no existe. El borrador no se aplicó.', [descarte]],
        pendiente: ['info', 'Hay un borrador guardado. Se recuperará cuando se puedan cargar los datos.', []],
        pestana: ['warning', 'El borrador cambió en otra pestaña. Revise el listado antes de enviar.', [
            boton('Usar la otra pestaña', acciones.usarOtraPestana),
            boton('Conservar esta pantalla', acciones.conservarPantalla)]],
    };
    const avisos = [
        incierto && ['warning', 'Hay un envío sin confirmar. No se reenvía solo: verifique antes de repetirlo.', []],
        sinAlmacen && ['error', 'No se puede guardar en este dispositivo. Lo escrito se conserva solo mientras esta pantalla siga abierta.', []],
        estado && mensajes[estado.tipo],
    ].filter(Boolean);
    // El contenedor siempre ocupa una línea: el aviso de guardado no desplaza el formulario al aparecer.
    const aviso = (
        <Box sx={{ minHeight: 48, mb: 1, '@media (max-width:359px)': { minHeight: 80 } }}>
            {avisos.map(([severidad, texto, botones]) => (
                <Alert key={texto} severity={severidad} sx={{
                    mb: 0.5, py: 0, alignItems: 'center',
                    '& .MuiAlert-message': {
                        flex: 1, minWidth: 0, py: 0.25, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 1,
                    },
                }}>
                    {texto}
                    {botones.length > 0 && <Box display="flex" flexWrap="wrap" gap={1}>{botones}</Box>}
                </Alert>
            ))}
        </Box>
    );

    return { acciones, aviso };
}
