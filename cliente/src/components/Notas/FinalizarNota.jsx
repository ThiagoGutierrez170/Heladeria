import { useEffect, useState } from 'react';
import { useBorrador } from '../../hooks/useBorrador';
import { leerNotaActiva } from '../../api/notas';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import {
    campoCantidad, cargando, disenoNota, falla, listaTarjetas, pagina, resumenNota, secundario, sumar, tarjetaProducto, vacio, colorAccion } from '../ui/vistas';
import Swal from 'sweetalert2';

const FinalizarNota = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [revision, setRevision] = useState(null);

    const [nota, setNota] = useState(null);
    const [falloCarga, setFalloCarga] = useState(false);
    const [intento, setIntento] = useState(0);
    const [catalogo, setCatalogo] = useState([]);
    const [devoluciones, setDevoluciones] = useState({});
    const borrador = useBorrador({
        operacion: 'cerrar', id,
        datos: { devoluciones: Object.fromEntries(Object.entries(devoluciones).filter(([, v]) => v !== '')) },
        aplicar: d => setDevoluciones(anterior => ({
            ...Object.fromEntries(Object.keys(anterior).map(k => [k, ''])), ...d.devoluciones,
        })),
    });
    const { acciones } = borrador;

    useEffect(() => {
        let vigente = true;
        const fetchCatalogo = async () => {
            if (await acciones.comprobar()) {
                if (!vigente) return;
                Swal.fire('Envío confirmado', 'La nota ya quedó finalizada con el envío anterior.', 'success');
                navigate(`/factura/${id}`);
                return;
            }
            try {
                const response = await leerNotaActiva(id);
                if (!vigente) return;

                if (response.data && Array.isArray(response.data.catalogo)) {
                    setNota(response.data);
                    setRevision(response.data.revision);
                    setCatalogo(response.data.catalogo);

                    const initialDevoluciones = response.data.catalogo.reduce((acc, item) => {
                        acc[item.helado_id._id] = ''; // Inicia con cadena vacía
                        return acc;
                    }, {});
                    setDevoluciones(initialDevoluciones);
                    acciones.iniciar({ devoluciones: {} }, response.data.revision,
                        d => Object.keys(d.devoluciones).every(k => Object.hasOwn(initialDevoluciones, k)));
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

    const handleDevolucionChange = (heladoId, value) => {
        setDevoluciones(anterior => ({ ...anterior, [heladoId]: value }));
    };

    // Devoluciones válidas: enteros entre 0 y lo entregado. Vacío cuenta como 0.
    const excedida = item => {
        const n = Number(devoluciones[item.helado_id._id] ?? '');
        return !Number.isSafeInteger(n) || n < 0 || n > item.cantidadTotal;
    };
    const bloqueado = catalogo.some(excedida);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (bloqueado) return;

        try {
            const response = await acciones.enviar({
                devoluciones: Object.fromEntries(Object.entries(devoluciones).map(([k, v]) => [k, Number(v)])),
            }, revision);

            if (response.status === 200) {
                Swal.fire('Nota Finalizada', 'Los productos devueltos han sido registrados.', 'success');
                navigate(`/factura/${id}`);
            }
        } catch (error) {
            const errorMessage = error.response?.data?.error || (!error.response && error.message) || 'Hubo un problema al finalizar la nota';
            Swal.fire('Error', errorMessage, 'error');
        }
    };

    const devueltas = sumar(Object.values(devoluciones));
    const entregadas = sumar(catalogo.map(item => item.cantidadTotal));

    const tarjetas = catalogo.map(item => {
        const id = item.helado_id._id;
        const error = excedida(item);
        const valor = devoluciones[id] ?? '';
        return tarjetaProducto({
            clave: id, imagen: item.helado_id.imagen, nombre: item.helado_id.nombre,
            resaltado: Number(valor) > 0, error,
            detalle: <>
                {secundario('Entregadas: ' + item.cantidadTotal)}
                {error
                    ? secundario('Máximo ' + item.cantidadTotal, true)
                    : secundario('Vendidas: ' + (item.cantidadTotal - Number(valor)))}
            </>,
            control: campoCantidad({
                etiqueta: 'Devueltas', nombre: item.helado_id.nombre, valor, error, maximo: item.cantidadTotal,
                cambiar: v => handleDevolucionChange(id, v),
            }),
        });
    });

    const contenido = !nota
        ? (falloCarga
            ? falla('No se pudo cargar el catálogo.', () => { setFalloCarga(false); setIntento(n => n + 1); })
            : cargando('Cargando productos…'))
        : catalogo.length === 0
            ? vacio('No hay productos disponibles en el catálogo.')
            : listaTarjetas('Devoluciones', tarjetas);

    return pagina({ titulo: 'Finalizar Nota', volver: () => navigate('/notas-activas'), textoVolver: 'Cancelar y volver' },
        <>
            {borrador.aviso}
            <form onSubmit={handleSubmit} noValidate>
                {disenoNota({
                    datos: nota && <Box mb={1.5}>
                        {resumenNota(nota)}
                        <Typography variant="body2" color="text.secondary">
                            Ingresá lo que volvió. Vacío cuenta como 0.
                        </Typography>
                    </Box>,
                    contenido,
                    resumen: !bloqueado && nota && `Vendidas: ${entregadas - devueltas} · Devueltas: ${devueltas}`,
                    error: bloqueado && 'Revisá las devoluciones marcadas.',
                    accion: (
                        <Button type="submit" variant="contained" {...colorAccion.finalizar} fullWidth size="large" disabled={bloqueado}>
                            Finalizar Nota
                        </Button>
                    ),
                })}
            </form>
        </>);
};

export default FinalizarNota;
