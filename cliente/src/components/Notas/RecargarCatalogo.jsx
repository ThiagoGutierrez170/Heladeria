import { useEffect, useRef, useState } from 'react';
import { useBorrador } from '../../hooks/useBorrador';
import { leerNotaActiva, leerProductos } from '../../api/notas';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import {
    campoCantidad, cargando, disenoNota, falla, listaTarjetas, pagina, resumenNota, sumar, tarjetaProducto, unidades, vacio, colorAccion } from '../ui/vistas';
import Swal from 'sweetalert2';

const RecargarCatalogo = () => {
    const { id } = useParams(); // ID de la nota
    const navigate = useNavigate();
    const [revision, setRevision] = useState(null);

    const [nota, setNota] = useState(null);
    const [falloCarga, setFalloCarga] = useState(false);
    const [intento, setIntento] = useState(0);
    const [catalogo, setCatalogo] = useState([]);
    const [helados, setHelados] = useState([]); // Lista de todos los helados activos
    const [recargas, setRecargas] = useState({});

    const [isSubmitting, setIsSubmitting] = useState(false);
    const disponibles = useRef(new Set());
    const borrador = useBorrador({
        operacion: 'recargar', id,
        datos: { cantidades: Object.fromEntries(Object.entries(recargas).filter(([, v]) => v !== '')) },
        aplicar: d => setRecargas(anterior => ({
            ...Object.fromEntries(Object.keys(anterior).map(k => [k, ''])),
            ...Object.fromEntries(Object.entries(d.cantidades).filter(([k]) => disponibles.current.has(k))),
        })),
    });
    const { acciones } = borrador;

    useEffect(() => {
        let vigente = true;
        const fetchCatalogo = async () => {
            if (await acciones.comprobar()) {
                if (!vigente) return;
                Swal.fire('Envío confirmado', 'La recarga del envío anterior ya se registró.', 'success');
                navigate('/notas-activas/');
                return;
            }
            try {
                // Obtener los helados activos
                const heladosResponse = await leerProductos(true);

                // Obtener la nota y el catálogo de la misma
                const response = await leerNotaActiva(id);
                if (!vigente) return;

                if (response.data && Array.isArray(response.data.catalogo)) {
                    setHelados(heladosResponse.data.filter(p => p.tipo === response.data.tipo));
                    setNota(response.data);
                    setRevision(response.data.revision);
                    setCatalogo(response.data.catalogo);

                    // Inicializa el estado de recargas para cada helado como cadena vacía
                    const initialRecargas = response.data.catalogo.reduce((acc, item) => {
                        acc[item.helado_id._id] = ''; // Usamos cadena vacía en lugar de 0
                        return acc;
                    }, {});
                    setRecargas(initialRecargas);
                    disponibles.current = new Set([...response.data.catalogo.map(item => item.helado_id._id),
                        ...heladosResponse.data.filter(p => p.tipo === response.data.tipo).map(p => p._id)]);
                    acciones.iniciar({ cantidades: {} }, response.data.revision,
                        d => Object.keys(d.cantidades).every(k => disponibles.current.has(k)));
                } else {
                    throw new Error('El catálogo no está disponible o está mal formado');
                }
            } catch (error) {
                if (!vigente) return;
                setFalloCarga(true);
                acciones.fallo(error);
                console.error('Error al cargar el catálogo:', error);
                Swal.fire('Error', 'Hubo un problema al cargar el catálogo.', 'error');
            }
        };

        fetchCatalogo();
        return () => { vigente = false; };
    }, [id, acciones, navigate, intento]);

    const handleRecargaChange = (heladoId, value) => {
        setRecargas({
            ...recargas,
            [heladoId]: value, // Ahora permitimos que el campo sea una cadena vacía
        });
    };

    const invalida = valor => !Number.isSafeInteger(Number(valor)) || Number(valor) < 0;
    const bloqueado = Object.values(recargas).some(invalida);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (bloqueado) return;
        
        // Evitar doble envío si ya se está procesando
        if (isSubmitting) return; 

        setIsSubmitting(true);
        try {
            const cantidades = Object.fromEntries(Object.entries(recargas).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));
            await acciones.enviar({ recargas: cantidades }, revision);
            Swal.fire('Recarga Exitosa', 'Las cantidades han sido recargadas en el catálogo.', 'success');
            navigate(`/notas-activas/`);
        } catch (error) {
            console.error('Error en la solicitud de recarga:', error.response || error);
            Swal.fire('Error', (error.response?.status === 409 && error.response.data.error) || (!error.response && error.message) || 'Hubo un problema al recargar el catálogo', 'error');
            setIsSubmitting(false); // Reactivar botón solo si falla
        }
    };

    // Obtener los helados que no están en la nota
    const heladosNoEnNota = helados.filter(helado => 
        !catalogo.some(item => item.helado_id._id === helado._id)
    );

    // Entrega anterior y nueva de cada producto.
    const tarjeta = (id, imagen, nombre, entregadas) => {
        const valor = recargas[id] ?? '';
        const error = invalida(valor);
        const agregado = error ? 0 : Number(valor);
        return tarjetaProducto({
            clave: id, imagen, nombre, resaltado: agregado > 0, error,
            detalle: (
                <Typography variant="body2" color={agregado > 0 ? 'primary' : 'text.secondary'} fontWeight={agregado > 0 ? 700 : 500}>
                    Entregadas: {entregadas}{agregado > 0 && <strong> → {entregadas + agregado}</strong>}
                </Typography>
            ),
            control: campoCantidad({
                etiqueta: 'Recargar', nombre, valor, error,
                cambiar: v => handleRecargaChange(id, v),
            }),
        });
    };

    const enNota = catalogo.map(item => tarjeta(item.helado_id._id, item.helado_id.imagen, item.helado_id.nombre, item.cantidadTotal));
    const otros = heladosNoEnNota.map(h => tarjeta(h._id, h.imagen, h.nombre, 0));

    const contenido = !nota
        ? (falloCarga
            ? falla('No se pudo cargar el catálogo.', () => { setFalloCarga(false); setIntento(n => n + 1); })
            : cargando('Cargando productos…'))
        : enNota.length + otros.length === 0
            ? vacio('No hay productos disponibles para recargar.')
            : <>
                {enNota.length > 0 && listaTarjetas('En la nota', enNota)}
                {otros.length > 0 && listaTarjetas('Otros productos', otros)}
            </>;

    const agregadas = bloqueado ? 0 : sumar(Object.values(recargas));

    return pagina({ titulo: 'Recargar Catálogo', volver: () => navigate('/notas-activas'), textoVolver: 'Cancelar y volver' },
        <>
            {borrador.aviso}
            <form onSubmit={handleSubmit} noValidate>
                {disenoNota({
                    datos: nota && <Box mb={1.5}>{resumenNota(nota)}</Box>,
                    contenido,
                    resumen: !bloqueado && nota && 'Se agregan: ' + unidades(agregadas),
                    error: bloqueado && 'Revisá las cantidades marcadas: deben ser enteros desde 0.',
                    accion: (
                        <Button type="submit" variant="contained" {...colorAccion.recargar} fullWidth size="large" disabled={bloqueado || isSubmitting}>
                            Guardar Recargas
                        </Button>
                    ),
                })}
            </form>
        </>);
};

export default RecargarCatalogo;
