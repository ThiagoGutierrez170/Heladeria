import { useEffect, useState } from 'react';
import { useBorrador } from '../../hooks/useBorrador';
import { leerNotaActiva } from '../../api/notas';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Container,
    Typography,
    TextField,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
} from '@mui/material';
import Swal from 'sweetalert2';

const FinalizarNota = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [revision, setRevision] = useState(null);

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
                acciones.fallo(error);
                console.error('Error al cargar el catálogo:', error);
                Swal.fire('Error', 'Hubo un problema al cargar el catálogo.', 'error');
            }
        };

        fetchCatalogo();
        return () => { vigente = false; };
    }, [id, acciones, navigate]);

    const handleDevolucionChange = (heladoId, value) => {
        setDevoluciones(anterior => ({ ...anterior, [heladoId]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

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

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Typography variant="h4" align="center" gutterBottom color="black" sx={{ mb: 3, fontSize: { xs: '24px', sm: '32px' } }}>
                Finalizar Nota
            </Typography>
            <Typography variant="body1" align="center" gutterBottom color="black" sx={{ fontSize: { xs: '16px', sm: '18px' } }}>
                Ingrese la cantidad de productos devueltos.
            </Typography>
            {borrador.aviso}
            <form onSubmit={handleSubmit}>
                <TableContainer component={Paper} sx={{ mt: 3 }}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell align="center" sx={{ fontSize: '16px' }}>
                                    <strong>Imagen</strong>
                                </TableCell>
                                <TableCell align="center" sx={{ fontSize: '16px' }}>
                                    <strong>Producto</strong>
                                </TableCell>
                                <TableCell align="center" sx={{ fontSize: '16px' }}>
                                    <strong>Cantidad Total</strong>
                                </TableCell>
                                <TableCell align="center" sx={{ fontSize: '16px' }}>
                                    <strong>Cantidad Devuelta</strong>
                                </TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {catalogo.length > 0 ? (
                                catalogo.map((item) => (
                                    <TableRow key={item.helado_id._id}>
                                        <TableCell align="center">
                                            <img
                                                src={item.helado_id.imagen}
                                                alt={item.helado_id.nombre}
                                                width={80}
                                                height={80}
                                                style={{ borderRadius: '8px' }}
                                            />
                                        </TableCell>
                                        <TableCell >
                                            <Typography sx={{ color: 'black', fontSize: '1.1rem', fontWeight: 'bold' }}>
                                            {item.helado_id.nombre}
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="center" sx={{ fontSize: '14px' }}>
                                            {item.cantidadTotal}
                                        </TableCell>
                                        <TableCell align="center">
                                            <TextField
                                                label="Devueltos"
                                                type="number"
                                                variant="outlined"
                                                fullWidth
                                                value={devoluciones[item.helado_id._id] ?? ''}
                                                onChange={(e) => handleDevolucionChange(item.helado_id._id, e.target.value)}
                                                inputProps={{ min: 0, max: item.cantidadTotal, step: 1, style: { fontSize: '16px' } }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} align="center" sx={{ fontSize: '14px' }}>
                                        No hay productos disponibles en el catálogo.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    fullWidth
                    sx={{ mt: 4, py: 2, fontSize: '16px' }}
                >
                    Finalizar Nota
                </Button>
                <Button
                    variant="outlined"
                    color="secondary"
                    onClick={() => navigate(`/notas-activas`)}
                    fullWidth
                    sx={{ mt: 2, py: 2, fontSize: '16px' }}
                >
                    Cancelar
                </Button>
            </form>
        </Container>
    );
};

export default FinalizarNota;
