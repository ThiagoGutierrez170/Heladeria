import { useEffect, useRef, useState } from 'react';
import { useBorrador } from '../../hooks/useBorrador';
import { leerNotaActiva, leerProductos } from '../../api/notas';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Typography, TextField, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import Swal from 'sweetalert2';

const RecargarCatalogo = () => {
    const { id } = useParams(); // ID de la nota
    const navigate = useNavigate();
    const [revision, setRevision] = useState(null);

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
                acciones.fallo(error);
                console.error('Error al cargar el catálogo:', error);
                Swal.fire('Error', 'Hubo un problema al cargar el catálogo.', 'error');
            }
        };

        fetchCatalogo();
        return () => { vigente = false; };
    }, [id, acciones, navigate]);

    const handleRecargaChange = (heladoId, value) => {
        setRecargas({
            ...recargas,
            [heladoId]: value, // Ahora permitimos que el campo sea una cadena vacía
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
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

    return (
        <Container maxWidth="md">
            <Typography variant="h4" align="center" gutterBottom color="black" sx={{ mb: 2 }}>
                Recargar Catálogo
            </Typography>
            {borrador.aviso}
            <form onSubmit={handleSubmit}>
                <TableContainer component={Paper} sx={{ mt: 2 }}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell align="center"><strong>Imagen</strong></TableCell>
                                <TableCell align="center"><strong>Producto</strong></TableCell>
                                <TableCell align="center"><strong>Cantidad Total</strong></TableCell>
                                <TableCell align="center"><strong>Cantidad a Recargar</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {/* Helados que ya están en el catálogo de la nota */}
                            {catalogo.map((item) => (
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
                                    <TableCell align="center">
                                        {item.helado_id.nombre}
                                    </TableCell>
                                    <TableCell align="center">
                                        {item.cantidadTotal}
                                    </TableCell>
                                    <TableCell align="center">
                                        <TextField
                                            label="Recargar"
                                            type="number"
                                            variant="outlined"
                                            fullWidth
                                            value={recargas[item.helado_id._id] || ''}  // Usa cadena vacía por defecto
                                            onChange={(e) => handleRecargaChange(item.helado_id._id, e.target.value)}
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}

                            {/* Helados que no están en la nota */}
                            {heladosNoEnNota.map((helado) => (
                                <TableRow key={helado._id}>
                                    <TableCell align="center">
                                        <img
                                            src={helado.imagen}
                                            alt={helado.nombre}
                                            width={80}
                                            height={80}
                                            style={{ borderRadius: '8px' }}
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        {helado.nombre}
                                    </TableCell>
                                    <TableCell align="center">0</TableCell> {/* Inicialmente 0 cantidad */}
                                    <TableCell align="center">
                                        <TextField
                                            label="Recargar"
                                            type="number"
                                            variant="outlined"
                                            fullWidth
                                            value={recargas[helado._id] || ''}  // Usa cadena vacía por defecto
                                            onChange={(e) => handleRecargaChange(helado._id, e.target.value)}
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    fullWidth
                    sx={{ mt: 3 }}
                >
                    Guardar Recargas
                </Button>
                <Button
                    variant="outlined"
                    color="secondary"
                    onClick={() => navigate(`/notas-activas`)}
                    fullWidth
                    sx={{ mt: 2 }}
                >
                    Cancelar
                </Button> 
            </form>
            <br /><br />
        </Container>
    );
};

export default RecargarCatalogo;
