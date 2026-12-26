import { useEffect, useState } from 'react';
//import axios from 'axios';
import api from '../../utils/api';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, FormControl, InputLabel, MenuItem, Paper, Select, TextField } from '@mui/material';
import { pagina } from '../ui/vistas';
import Swal from 'sweetalert2';


const EditarUsuario = () => {
    const [usuario, setUsuario] = useState({
        nombreUsuario: '',
        correo: '',
        contraseña: '',
        rol: 'usuario'
    });

    //console.log(usuario.contraseña);
    const { id } = useParams();
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUsuario = async () => {
            try {
                const res = await api.get(`/usuario/${id}`);
                const { nombreUsuario, correo, rol } = res.data;
                setUsuario({
                    nombreUsuario,
                    correo,
                    contraseña: '',  // Mostrar vacío o valor predeterminado en el formulario
                    rol
                });
            } catch (error) {
                console.error('Error fetching user data:', error);
            }
        };
        fetchUsuario();
    }, [id, navigate]);

    const handleChange = (e) => {
        setUsuario({ ...usuario, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/usuario/${id}`, usuario);
            Swal.fire('Usuario actualizado', 'El usuario ha sido actualizado.', 'success');
            navigate('/usuarios');  // Redirige a la lista de usuarios
        } catch (error) {
            Swal.fire('Error', 'Hubo un problema al actualizar el usuario.', 'error');
        }
    };


    const handleCancel = () => {
        navigate('/usuarios');
    };



    const campo = (name, label, extra) => (
        <TextField label={label} name={name} value={usuario[name]} onChange={handleChange} fullWidth margin="dense" {...extra} />
    );

    return pagina({ titulo: 'Editar Usuario', volver: handleCancel, textoVolver: 'Cancelar y volver', ancho: 560 },
        <Paper component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
            {campo('nombreUsuario', 'Nombre de Usuario', { required: true })}
            {campo('correo', 'Correo', { type: 'email', required: true })}
            {campo('contraseña', 'Contraseña', { type: 'password' })}
            <FormControl fullWidth margin="dense">
                <InputLabel id="rol-label">Rol</InputLabel>
                <Select labelId="rol-label" name="rol" value={usuario.rol} onChange={handleChange} label="Rol">
                    <MenuItem value="usuario">Usuario</MenuItem>
                    <MenuItem value="supervisor">Supervisor</MenuItem>
                    <MenuItem value="administrador">Administrador</MenuItem>
                </Select>
            </FormControl>
            <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 2 }}>Actualizar</Button>
            <Button variant="outlined" fullWidth onClick={handleCancel} sx={{ mt: 1 }}>Cancelar</Button>
        </Paper>);
};

export default EditarUsuario;
