import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import {
    Box, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography
} from '@mui/material';
import { cargando, conAnchoDeImagen, falla, letra, miniatura, pagina, tablaAdaptable, colorAccion } from '../ui/vistas';
import Swal from 'sweetalert2';
import { toPng } from 'html-to-image';
import HistorialRecargas from './HistorialRecargas';

const NotaActiva = () => {
    const { id } = useParams();
    const [nota, setNota] = useState(null);
    const [falloCarga, setFalloCarga] = useState(false);
    const [intento, setIntento] = useState(0);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchNotaDetalle = async () => {
            try {
                const response = await api.get(`/nota/activas/${id}?vista=detalle`);
                setNota(response.data);
            } catch {
                setFalloCarga(true);
                Swal.fire('Error', 'Hubo un problema al cargar la nota.', 'error');
            }
        };
        fetchNotaDetalle();
    }, [id, intento]);

    const handleDescargarImagen = () => {
        const node = document.getElementById('area-nota');
        if (!node) return;

        Swal.fire({
            title: 'Generando imagen...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        // Configuración para una imagen limpia y sin scroll
        const width = 370; // Ancho fijo ideal para móviles y PC

        conAnchoDeImagen(node, '20px', () => toPng(node, {
            backgroundColor: '#ffffff',
            width: width,
            style: {
                transform: 'scale(1)',
                padding: '20px',
                width: `${width}px`,
                height: 'auto',
                overflow: 'visible', // ELIMINA LAS BARRAS DE DESPLAZAMIENTO
                margin: '0'
            },
            filter: (domNode) => {
                if (domNode.tagName === 'TH' && domNode.innerText.trim() === 'Imagen') return false;
                if (domNode.tagName === 'TD' && domNode.getAttribute('data-column') === 'imagen') return false;
                if (domNode.tagName === 'IMG') return false;
                return true;
            }
        }))
        .then((dataUrl) => {
            const link = document.createElement('a');
            link.download = `nota-${id}.png`;
            link.href = dataUrl;
            link.click();
            Swal.close();
        })
        .catch((error) => {
            console.error('Error al generar la imagen:', error);
            Swal.fire('Error', 'No se pudo generar la imagen.', 'error');
        });
    };

    const handleEditar = () => navigate(`/editar-nota/${id}`);
    const handleRecargarCatalogo = () => navigate(`/recargar-catalogo/${id}`);
    const handleEliminar = async () => {
        const confirm = await Swal.fire({ title: '¿Estás seguro?', text: "Esta acción eliminará la nota.", icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'Eliminar' });
        if (confirm.isConfirmed) {
            try { await api.delete(`/nota/${id}`, { data: { revision: nota.revision } }); navigate('/notas-activas'); }
            catch (error) { Swal.fire('Error!', error.response?.data?.error || 'Problema al eliminar.', 'error'); }
        }
    };
    const handleFinalizarNota = () => navigate(`/finalizar-nota/${id}`);

    const cabecera = { titulo: 'Nota activa', volver: () => navigate('/notas-activas'), ancho: 640 };

    if (!nota) {
        return pagina(cabecera, falloCarga
            ? falla('No se pudo cargar la nota.', () => { setFalloCarga(false); setIntento(n => n + 1); })
            : cargando('Cargando nota…'));
    }

    const boton = (texto, accion, extra) => (
        <Button fullWidth variant="contained" onClick={accion} {...extra}>{texto}</Button>
    );

    return pagina(cabecera,
        <>
            {/* ÁREA DE CAPTURA - Optimizada */}
            <Box id="area-nota" sx={{ p: 1, backgroundColor: 'white', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                <Typography variant="h5" align="center" sx={{ mb: 2, fontWeight: 'bold', color: 'black', ...letra(24) }}>
                    Detalle de Nota Activa
                </Typography>

                {/* Tabla Info Vendedor - Más compacta */}
                <TableContainer component={Paper} sx={{ mb: 2, boxShadow: 'none', border: '1px solid #ddd' }}>
                    <Table size="small" sx={{ '& th, & td': { px: 1 } }}>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: '#f9f9f9' }}>
                                <TableCell sx={{ fontWeight: 'bold', ...letra(16) }}>Playa</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', ...letra(16) }}>Vendedor</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            <TableRow>
                                <TableCell sx={letra(18)}>{nota.playa}</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', overflowWrap: 'anywhere', ...letra(22) }}>
                                    {nota.vendedor_id ? `${nota.vendedor_id.nombre} ${nota.vendedor_id.apellido}` : '---'}
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </TableContainer>

                <Typography variant="subtitle1" align="center" sx={{ mb: 1, fontWeight: 'bold', ...letra(18) }}>
                    Catálogo de Helados
                </Typography>

                {/* Tabla Productos - Sin scrollbars y con anchos fijos */}
                <TableContainer component={Paper} sx={{ boxShadow: 'none', border: '1px solid #ddd', overflow: 'hidden', ...tablaAdaptable }}>
                    <Table size="small" sx={{ '& th, & td': { px: 0.75 } }}>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: '#f9f9f9' }}>
                                <TableCell data-column="imagen" align="center" sx={letra(16)}>Imagen</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', ...letra(16) }}>Producto</TableCell>
                                <TableCell align="center" sx={{ fontWeight: 'bold', width: 64, ...letra(16) }}>Cant.</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {nota.catalogo.map((item) => (
                                <TableRow key={item.helado_id._id}>
                                    <TableCell data-column="imagen" align="center">
                                        {miniatura(item.helado_id.imagen)}
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere', ...letra(18) }}>
                                        {item.helado_id.nombre}
                                    </TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 'bold', ...letra(24) }}>
                                        {item.cantidadTotal}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>

            {/* Fuera del área de captura: la imagen solo lleva acumulados. */}
            <HistorialRecargas
                recargas={nota.recargas}
                productos={nota.catalogo.map(item => ({
                    id: item.helado_id._id, nombre: item.helado_id.nombre,
                    inicial: item.cantidad_inicial, recargado: item.totalRecargado, entregado: item.cantidadTotal
                }))}
            />

            {/* Botones de acciones (Fuera del área de captura) */}
            <Box display="grid" gridTemplateColumns="repeat(2, minmax(0,1fr))" gap={1} mt={2}>
                {boton('Recargar', handleRecargarCatalogo, colorAccion.recargar)}
                {boton('Finalizar', handleFinalizarNota, colorAccion.finalizar)}
                {boton('Editar', handleEditar, colorAccion.editar)}
                {boton('Imagen', handleDescargarImagen, colorAccion.imagen)}
                {boton('Eliminar', handleEliminar, { ...colorAccion.eliminar, sx: { gridColumn: '1 / -1', mt: 1 } })}
            </Box>
        </>);
};

export default NotaActiva;