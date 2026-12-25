import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Box, Button, MenuItem, Paper, TextField, Typography } from '@mui/material';
import Add from '@mui/icons-material/Add';
import { cargando, distintivoTurno, falla, pagina, vacio } from '../ui/vistas';

const ListaNotasActivas = () => {
    const [notas, setNotas] = useState([]);
    const [filteredNotas, setFilteredNotas] = useState([]);
    const [selectedPlaya, setSelectedPlaya] = useState('');
    const [estado, setEstado] = useState('cargando');
    const [intento, setIntento] = useState(0);
    const navigate = useNavigate();

    // Las opciones de playas
    const playas = ['San José', 'Mboi ka´e', 'San Isidro', 'Evento'];

    useEffect(() => {
        const fetchNotasActivas = async () => {
            try {
                const response = await api.get('/nota/activas');
                const data = response.data.map((nota) => ({
                    ...nota,
                    title: nota.playa, // Aseguramos que el campo title sea la playa
                }));
                setNotas(data);
                setFilteredNotas(data); // Inicialmente muestra todas
                setEstado('listo');
            } catch (error) {
                console.error('Error al obtener las notas activas:', error);
                setEstado('error');
            }
        };

        fetchNotasActivas();
    }, [intento]);

    const handlePlayaChange = (event) => {
        const selected = event.target.value;
        setSelectedPlaya(selected);

        // Filtramos las notas por la playa seleccionada
        const filtered = notas.filter((nota) =>
            nota.playa.toLowerCase().includes(selected.toLowerCase())
        );
        setFilteredNotas(filtered);
    };

    const handleVerDetalle = (id) => {
        navigate(`/nota-activa/${id}`);
    };

    const tarjetas = (
        <Box display="grid" gap={1} gridTemplateColumns={{ xs: 'minmax(0,1fr)', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }}>
            {filteredNotas.map(nota => (
                <Paper key={nota._id} sx={{ p: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, minWidth: 0 }}>
                    <Box sx={{ flex: '999 1 11rem', minWidth: 0, overflowWrap: 'anywhere' }}>
                        <Typography variant="h6" component="p">
                            {nota.vendedor_id
                                ? `${nota.vendedor_id.nombre} ${nota.vendedor_id.apellido}`
                                : 'Sin vendedor asignado'}
                        </Typography>
                        <Typography color="text.secondary">{nota.playa}</Typography>
                        {distintivoTurno(nota.turno)}
                    </Box>
                    <Button variant="outlined" onClick={() => handleVerDetalle(nota._id)} sx={{ flex: '1 0 auto' }}>
                        Ver Detalle
                    </Button>
                </Paper>
            ))}
        </Box>
    );

    return pagina({
        titulo: 'Notas Activas',
        acciones: <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/agregar-nota')}>Nueva nota</Button>,
    },
        <>
            <TextField select fullWidth label="Selecciona una Playa" value={selectedPlaya} onChange={handlePlayaChange}
                sx={{ mb: 1.5, maxWidth: { sm: 360 } }}>
                <MenuItem value=""><em>Todos</em></MenuItem>
                {playas.map(playa => <MenuItem key={playa} value={playa}>{playa}</MenuItem>)}
            </TextField>
            {estado === 'cargando' ? cargando('Cargando notas…')
                : estado === 'error' ? falla('No se pudieron cargar las notas activas.', () => {
                    setEstado('cargando');
                    setIntento(n => n + 1);
                })
                    : filteredNotas.length === 0
                        ? vacio(selectedPlaya ? 'No hay notas activas en esta playa.' : 'No hay notas activas.')
                        : tarjetas}
        </>);
};

export default ListaNotasActivas;
