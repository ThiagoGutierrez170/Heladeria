import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import {
    Box, Button, Grid, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography
} from '@mui/material';
import { cargando, conAnchoDeImagen, falla, letra, miniatura, pagina, tablaAdaptable, colorAccion } from '../ui/vistas';
import Swal from 'sweetalert2';
import { toPng } from 'html-to-image';

const Factura = () => {
    const { id } = useParams();
    const [catalogo, setCatalogo] = useState([]);
    const [gananciaTotal, setGananciaTotal] = useState(0);
    const [notaInfo, setNotaInfo] = useState(null);
    const area = useRef(null);
    const [generando, setGenerando] = useState(false);
    const [falloCarga, setFalloCarga] = useState(false);
    const [intento, setIntento] = useState(0);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchNota = async () => {
            try {
                const response = await api.get(`/nota/finalizadas/${id}/factura`);
                const { detallesFactura, gananciaTotalBase, vendedor, playa, createdAt } = response.data;

                const catalogoCalculado = detallesFactura.map((item) => ({
                    nombre: item.nombre,
                    imagen: item.imagen,
                    cantidadVendida: item.cantidadVendida,
                    gananciaBaseHelado: item.gananciaBase
                }));

                setCatalogo(catalogoCalculado);
                setGananciaTotal(gananciaTotalBase);
                setNotaInfo({
                    vendedor,
                    playa,
                    fecha: new Date(createdAt).toLocaleDateString()
                });
            } catch (error) {
                console.error('Error al cargar la nota:', error);
                setFalloCarga(true);
            }
        };
        fetchNota();
    }, [id, intento]);

    const formatearGs = (valor) => {
        return new Intl.NumberFormat('es-PY', {
            style: 'decimal',
            maximumFractionDigits: 0,
            minimumFractionDigits: 0
        }).format(valor);
    };

    // --- FUNCIÓN DE DESCARGA AÑADIDA ---
    const handleDescargarImagen = () => {
        const node = area.current;
        if (!node) return;

        setGenerando(true);

        const width = 370; // Ajustado para que el total y las tablas quepan bien

        conAnchoDeImagen(node, '5px', () => toPng(node, {
            backgroundColor: '#ffffff',
            width: width,
            style: {
                transform: 'scale(1)',
                padding: '5px',
                width: `${width}px`,
                height: 'auto',
                overflow: 'visible',
                margin: '0'
            },
            filter: (domNode) => {
                // Filtramos la columna de imagen para la captura
                if (domNode.tagName === 'TH' && domNode.innerText.trim() === 'Imagen') return false;
                if (domNode.tagName === 'TD' && domNode.getAttribute('data-column') === 'imagen') return false;
                if (domNode.tagName === 'IMG') return false;
                return true;
            }
        }))
        .then((dataUrl) => {
            if (area.current !== node) return;
            const link = document.createElement('a');
            link.download = `factura-${id}.png`;
            link.href = dataUrl;
            link.click();
        })
        .catch(() => {
            if (area.current !== node) return;
            Swal.fire('Error', 'No se pudo generar la imagen.', 'error');
        }).finally(() => { if (area.current === node) setGenerando(false); });
    };

    return pagina({ titulo: 'Factura', volver: () => navigate('/registro-finalizados'), ancho: 640 },
        <>
            <Button variant="contained" fullWidth onClick={handleDescargarImagen}
                disabled={generando || !notaInfo} sx={{ mb: 1.5, ...colorAccion.imagen.sx,
                    '&.Mui-disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled' } }}>
                {generando ? 'Generando factura…' : 'Descargar Imagen'}
            </Button>
            {!notaInfo && (falloCarga
                ? falla('No se pudo cargar la nota.', () => { setFalloCarga(false); setIntento(n => n + 1); })
                : cargando('Cargando comprobante…'))}

            {/* ÁREA DE CAPTURA - ID: area-factura */}
            <Box ref={area} id="area-factura" sx={{
                backgroundColor: 'white', p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1,
                display: notaInfo ? 'block' : 'none',
            }}>
                <Typography variant="h5" align="center" color="black" gutterBottom sx={{ fontWeight: 'bold', ...letra(24) }}>
                    Factura de Nota
                </Typography>

                {notaInfo && (
                    <Paper variant="outlined" sx={{ p: 2, mb: 2, border: '1px solid #ddd' }}>
                        <Grid container spacing={1}>
                            <Grid item xs={12}>
                                <Typography sx={{ overflowWrap: 'anywhere', ...letra(20) }}>
                                    <strong>Vendedor:</strong> {notaInfo.vendedor ? `${notaInfo.vendedor.nombre} ${notaInfo.vendedor.apellido}` : '---'}
                                </Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography sx={letra(18)}><strong>Playa:</strong> {notaInfo.playa}</Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography sx={letra(18)}><strong>Fecha:</strong> {notaInfo.fecha}</Typography>
                            </Grid>
                        </Grid>
                    </Paper>
                )}

                <TableContainer component={Paper} variant="outlined" sx={{ mb: 2, border: '1px solid #ddd', ...tablaAdaptable }}>
                    <Table size="small" sx={{ '& th, & td': { px: 0.5, color: 'black' }, '& th': letra(16) }}>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                                <TableCell align="center" data-column="imagen"><strong>Imagen</strong></TableCell>
                                <TableCell><strong>Helado</strong></TableCell>
                                <TableCell align="center" sx={{ py: 1, px: 0.5 }}><strong>Cant.</strong></TableCell>
                                <TableCell align="right"><strong>Total</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {catalogo.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell align="center" data-column="imagen">
                                        {miniatura(item.imagen)}
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 600, overflowWrap: 'anywhere', ...letra(18) }}>{item.nombre}</TableCell>
                                    <TableCell align="center" sx={{ py: 0.75, fontWeight: 'bold', ...letra(22) }}>{item.cantidadVendida}</TableCell>
                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', ...letra(18) }}>
                                        {formatearGs(item.gananciaBaseHelado)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Box sx={{ mt: 2, p: 2, borderTop: '2px solid #333' }}>
                    <Typography variant="h5" align="right" color="black" sx={{ fontWeight: 'bold', ...letra(28) }}>
                        TOTAL: {formatearGs(gananciaTotal)} Gs
                    </Typography>
                </Box>
            </Box>
        </>);
};

export default Factura;