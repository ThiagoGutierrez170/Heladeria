import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import Swal from 'sweetalert2';
import HistorialRecargas from './HistorialRecargas';
import { Box, Button, Paper, Typography } from '@mui/material';
import { cargando, datos, falla, listaTarjetas, miniatura, pagina, totales as importes, vacio, colorAccion } from '../ui/vistas';

const DetalleNota = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Estados
    const [detallesGanancias, setDetallesGanancias] = useState([]);
    const [totales, setTotales] = useState({ minima: 0, base: 0, venta: 0 });
    const [notaInfo, setNotaInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [fallo, setFallo] = useState(false);
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        const fetchNota = async () => {
            try {
                const response = await api.get(`/nota/finalizadas/${id}/detalle`);
                
                // Ahora response.data será un OBJETO puro, gracias al arreglo en el backend
                if (response.data) {
                    const { 
                        detallesGanancias, 
                        gananciaMinima, gananciaBase, gananciaTotal, 
                        vendedor_id, playa, fecha
                    } = response.data;

                    setDetallesGanancias(detallesGanancias || []);
                    setTotales({ 
                        minima: gananciaMinima || 0, 
                        base: gananciaBase || 0, 
                        venta: gananciaTotal || 0 
                    });
                    setNotaInfo({ vendedor: vendedor_id, playa, fecha, revision: response.data.revision, recargas: response.data.recargas });
                }
            } catch (error) {
                console.error('Error cargando nota:', error);
                setFallo(true);
                Swal.fire('Error', 'No se pudieron cargar los detalles', 'error');
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchNota();
    }, [id, intento]);

    const handleEliminar = async () => {
        const result = await Swal.fire({
            title: '¿Eliminar Nota?',
            text: "Se borrará permanentemente.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Sí, eliminar'
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/nota/${id}`, { data: { revision: notaInfo.revision } });
                await Swal.fire('Eliminado', '', 'success');
                navigate('/registro-finalizados');
            } catch (error) {
                Swal.fire('Error', error.response?.data?.error || 'No se pudo eliminar', 'error');
            }
        }
    };

    const formatearGs = (valor) => new Intl.NumberFormat('es-PY', { style: 'decimal' }).format(valor || 0);

    const cabecera = { titulo: 'Detalle de la Nota', volver: () => navigate(-1), ancho: 900 };
    if (loading) return pagina(cabecera, cargando('Cargando nota…'));
    if (!notaInfo) {
        return pagina(cabecera, fallo
            ? falla('No se pudo cargar la nota.', () => { setFallo(false); setLoading(true); setIntento(n => n + 1); })
            : vacio('No se encontró la nota.'));
    }

    const productos = detallesGanancias.map((item, index) => (
        <Paper component="li" key={index} sx={{ p: 1, minWidth: 0 }}>
            <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                {miniatura(item.imagen)}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{item.nombre}</Typography>
                    <Typography fontWeight={700} fontSize="1.375rem">Cant. {item.cantidadVendida}</Typography>
                </Box>
            </Box>
            {datos([
                ['G. Mínima', formatearGs(item.gananciaMinima)],
                ['G. Base', formatearGs(item.gananciaBase)],
                ['G. Total', formatearGs(item.gananciaTotal)],
            ], 96)}
        </Paper>
    ));

    return pagina({
        ...cabecera,
        acciones: <Button variant="contained" {...colorAccion.editar} onClick={() => navigate(`/editar-finalizado/${id}`)}>Editar Nota</Button>,
    },
        <>
            <Paper sx={{ p: 1.5, mb: 1.5 }}>
                {datos([
                    ['Vendedor', notaInfo.vendedor ? `${notaInfo.vendedor.nombre} ${notaInfo.vendedor.apellido || ''}` : 'N/A'],
                    ['Playa', notaInfo.playa],
                    ['Fecha', notaInfo.fecha ? new Date(notaInfo.fecha).toLocaleDateString() : '-'],
                ])}
            </Paper>

            {listaTarjetas('Productos Vendidos', productos)}

            <HistorialRecargas
                recargas={notaInfo.recargas}
                productos={detallesGanancias.map(item => ({
                    id: item.helado_id, nombre: item.nombre,
                    inicial: item.cantidadInicial, recargado: item.totalRecargado, entregado: item.cantidadOriginal
                }))}
            />

            <Paper sx={{ p: 1.5 }}>
                <Typography variant="subtitle2" component="h2" color="text.secondary" sx={{ mb: 1 }}>Totales</Typography>
                {importes([
                    ['Mínima', formatearGs(totales.minima) + ' Gs'],
                    ['Base', formatearGs(totales.base) + ' Gs'],
                    ['Total', formatearGs(totales.venta) + ' Gs'],
                ])}
            </Paper>

            <Button variant="contained" {...colorAccion.eliminar} fullWidth sx={{ mt: 3 }} onClick={handleEliminar}>
                Eliminar Nota
            </Button>
        </>);
};

export default DetalleNota;