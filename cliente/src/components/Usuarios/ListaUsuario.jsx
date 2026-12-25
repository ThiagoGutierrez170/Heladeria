import { useEffect, useState, useCallback } from 'react';
//import axios from 'axios';
import api from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { Box, Button, IconButton, Paper, Typography } from '@mui/material';
import { cargando, falla, pagina, vacio } from '../ui/vistas';
import EditIcon from '@mui/icons-material/Edit';
import Swal from 'sweetalert2';

const ListaUsuario = () => {
    const [usuarios, setUsuarios] = useState([]);
    const navigate = useNavigate();
    const [estado, setEstado] = useState('cargando');
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        const fetchUsuarios = async () => {
            try {
                const res = await api.get('/usuario/lista');
                setUsuarios(res.data);
                setEstado('listo');
            } catch (error) {
                console.error("Error al obtener los usuarios", error);
                setEstado('error');
                Swal.fire('Error', 'No se pudo cargar la lista de usuarios', 'error');
            }
        };

        fetchUsuarios();
    }, [navigate, intento]);

    const handleCrearUsuario = () => {
        navigate('/crear-usuario');
    };

    const handleEdit = useCallback((usuarioId) => {
        if (!usuarioId) {
            Swal.fire('Error', 'ID de usuario no válido', 'error');
            return;
        }
        navigate(`/usuario-editar/${usuarioId}`);
    }, [navigate]);

    const tarjetas = usuarios.map(usuario => (
        <Paper key={usuario._id} sx={{ p: 1.5, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography fontWeight={700}>{usuario.nombreUsuario}</Typography>
                <Typography variant="body2" color="text.secondary">Correo: {usuario.correo}</Typography>
                <Typography variant="body2" color="primary" fontWeight={600}>{usuario.rol.toUpperCase()}</Typography>
            </Box>
            <IconButton color="primary" aria-label={'Editar ' + usuario.nombreUsuario} onClick={() => handleEdit(usuario._id)}>
                <EditIcon />
            </IconButton>
        </Paper>
    ));

    return pagina({
        titulo: 'Lista de Usuarios', ancho: 720,
        acciones: <Button variant="contained" onClick={handleCrearUsuario}>Crear Usuario</Button>,
    },
        estado === 'cargando' ? cargando('Cargando usuarios…')
            : estado === 'error' ? falla('No se pudo cargar la lista de usuarios.', () => {
                setEstado('cargando');
                setIntento(n => n + 1);
            })
                : usuarios.length === 0 ? vacio('No hay usuarios.') : tarjetas);
};

export default ListaUsuario;