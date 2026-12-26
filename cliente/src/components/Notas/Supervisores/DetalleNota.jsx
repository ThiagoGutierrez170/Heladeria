import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../../utils/api';
import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { cargando, datos as pares, falla, pagina, vacio } from '../../ui/vistas';

const DetalleNotaS = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [datos, setDatos] = useState(null);
    const [loading, setLoading] = useState(true);
    const [fallo, setFallo] = useState(false);
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        const fetchDetalle = async () => {
            try {
                const response = await api.get(`/nota/finalizadas/${id}/detalle-supervisor`);
                setDatos(response.data);
            } catch (error) {
                console.error('Error:', error);
                setFallo(true);
            } finally {
                setLoading(false);
            }
        };
        fetchDetalle();
    }, [id, intento]);

    const formatearGs = (valor) => new Intl.NumberFormat('es-PY').format(valor || 0);

    const cabecera = { titulo: 'Resumen de Nota', volver: () => navigate(-1), textoVolver: 'Volver al Listado', ancho: 720 };
    if (loading) return pagina(cabecera, cargando('Cargando nota…'));
    if (!datos) {
        return pagina(cabecera, fallo
            ? falla('No se pudo cargar la nota.', () => { setFallo(false); setLoading(true); setIntento(n => n + 1); })
            : vacio('No se encontró la nota.'));
    }

    const mostrarSubtotales = datos.detallesVenta.some(item => item.subtotalVenta != null);
    return pagina(cabecera,
        <>
            <Paper sx={{ p: 1.5, mb: 1.5 }}>
                {pares([
                    ['Vendedor', `${datos.vendedor?.nombre ?? ''} ${datos.vendedor?.apellido ?? ''}`],
                    ['Playa', datos.playa],
                    ['Fecha', new Date(datos.fecha).toLocaleDateString()],
                ])}
            </Paper>

            <TableContainer component={Paper} sx={{ mb: 1.5 }}>
                <Table size="small" sx={{ '& th, & td': { px: 0.75, overflowWrap: 'anywhere' } }}>
                    <TableHead>
                        <TableRow>
                            <TableCell><strong>Producto</strong></TableCell>
                            <TableCell align="center"><strong>Cantidad Vendida</strong></TableCell>
                            {mostrarSubtotales && <TableCell align="right"><strong>Subtotal Venta</strong></TableCell>}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {datos.detallesVenta.map((item, index) => (
                            <TableRow key={index}>
                                <TableCell sx={{ fontSize: '1.125rem', fontWeight: 600 }}>{item.nombre}</TableCell>
                                <TableCell align="center" sx={{ fontSize: '1.375rem', fontWeight: 700 }}>{item.cantidadVendida}</TableCell>
                                {mostrarSubtotales && <TableCell align="right">{item.subtotalVenta != null && formatearGs(item.subtotalVenta) + ' Gs'}</TableCell>}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            <Paper sx={{ p: 1.5, textAlign: 'right' }}>
                <Typography color="text.secondary">Venta Total:</Typography>
                <Typography variant="h4" component="p" color="primary">{formatearGs(datos.totalGeneralVenta)} Gs</Typography>
            </Paper>
        </>);
};

export default DetalleNotaS;