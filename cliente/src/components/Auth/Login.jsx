import { useState } from 'react';
//import axios from 'axios';
import api, { actualizarToken } from '../../utils/api';
import { Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import Icecream from '@mui/icons-material/Icecream';
import { useNavigate } from 'react-router-dom';

const Login = ({ alIngresar }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await api.post('/sesiones/login', { correo: email, contraseña: password });
            const { token } = response.data;

            alIngresar();
            actualizarToken(token);
            navigate('/', { replace: true });
        } catch (error) {
            setLoading(false);
            setError(error.response?.status === 401 ? 'Correo o contraseña incorrectos' :
                error.response?.status === 429 ? 'Demasiados intentos. Intente más tarde.' : 'Servicio no disponible. Puede reintentar.');
        }
    };


    return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', p: 2 }}>
            <Paper sx={{ width: '100%', maxWidth: 400, p: 3, textAlign: 'center' }}>
                <Icecream color="primary" sx={{ fontSize: 40 }} />
                <Typography variant="h4" component="h1" gutterBottom>
                    Iniciar Sesión
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={3}>
                    Gestión de Inventario de la heladería.
                </Typography>
                <form onSubmit={handleLogin}>
                    <Stack spacing={2}>
                        <TextField
                            label="Correo electrónico"
                            type="email"
                            autoComplete="username"
                            fullWidth
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            error={Boolean(error)}
                        />
                        <TextField
                            label="Contraseña"
                            type="password"
                            autoComplete="current-password"
                            fullWidth
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            error={Boolean(error)}
                            helperText={error}
                        />
                        <Button type="submit" variant="contained" size="large" disabled={loading} fullWidth>
                            {loading ? <CircularProgress size={24} color="inherit" /> : 'Ingresar'}
                        </Button>
                    </Stack>
                </form>
            </Paper>
        </Box>
    );
};

export default Login;
