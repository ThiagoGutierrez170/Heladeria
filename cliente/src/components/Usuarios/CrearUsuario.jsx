import { useState } from 'react';
//import axios from 'axios';
import api from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { Button, CircularProgress, FormControl, InputLabel, MenuItem, Paper, Select, TextField } from '@mui/material';
import { pagina } from '../ui/vistas';
import Swal from 'sweetalert2';


const CrearUsuario = () => {
    const [usuario, setUsuario] = useState({
        nombreUsuario: '',
        correo: '',
        contraseña: '',
        rol: 'usuario'
    });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();


    const handleChange = (e) => {
        setUsuario({ ...usuario, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/usuario/', usuario);
            Swal.fire('Usuario agregado!', 'Has agregado correctamente al usuario.', 'success');
            navigate('/usuarios');
        } catch (error) {
            Swal.fire('Error', 'Error al crear usuario', 'error');
        } finally {
            setLoading(false);
        }
    };

    const campo = (name, label, extra) => (
        <TextField margin="dense" required fullWidth id={name} label={label} name={name} value={usuario[name]}
            onChange={handleChange} {...extra} />
    );
    const volver = () => navigate('/usuarios');

    return pagina({ titulo: 'Crear Usuario', volver, textoVolver: 'Cancelar y volver', ancho: 560 },
        <Paper component="form" onSubmit={handleSubmit} noValidate sx={{ p: 2 }}>
            {campo('nombreUsuario', 'Nombre de Usuario', { autoFocus: true })}
            {campo('correo', 'Correo', { type: 'email' })}
            {campo('contraseña', 'Contraseña', { type: 'password' })}
            <FormControl fullWidth margin="dense">
                <InputLabel id="rol-label">Rol</InputLabel>
                <Select labelId="rol-label" id="rol" name="rol" value={usuario.rol} onChange={handleChange} label="Rol">
                    <MenuItem value="usuario">Usuario</MenuItem>
                    <MenuItem value="supervisor">Supervisor</MenuItem>
                    <MenuItem value="administrador">Administrador</MenuItem>
                </Select>
            </FormControl>
            <Button type="submit" variant="contained" fullWidth size="large" disabled={loading} sx={{ mt: 2 }}>
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Crear Usuario'}
            </Button>
            <Button variant="outlined" fullWidth onClick={volver} sx={{ mt: 1 }}>Cancelar</Button>
        </Paper>);
}

export default CrearUsuario;
