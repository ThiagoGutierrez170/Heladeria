import { useState } from 'react';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { pagina } from '../ui/vistas';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Swal from 'sweetalert2/dist/sweetalert2.js';
//import 'sweetalert2/src/sweetalert2.scss';
//import axios from 'axios';
import api from '../../utils/api';
import { useNavigate } from 'react-router-dom';

const VendedoresForm = () => {
    const [nombre, setNombre] = useState("");
    const [apellido, setApellido] = useState("");
    const [edad, setEdad] = useState("");
    const [ci, setCi] = useState("");
    const [contacto, setContacto] = useState("");
    const [estado, setEstado] = useState(true);
    const [errors, setErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState("");
    const navigate = useNavigate();

    const handleCancel = () => {
        navigate('/vendedores');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const newErrors = {};

        if (!nombre) newErrors.nombre = 'Por favor proporciona el nombre';
        if (!apellido) newErrors.apellido = 'Por favor proporciona el apellido';
        if (!edad) newErrors.edad = 'Por favor proporciona la edad';
        if (!ci) newErrors.ci = 'Por favor proporciona su número de cédula';
        if (!contacto) newErrors.contacto = 'Por favor proporciona su contacto';
        if (!estado) newErrors.estado = 'Por favor proporciona el estado del vendedor';

        setErrors(newErrors);

        if (Object.keys(newErrors).length === 0) {
            try {
                const response = await api.post('/vendedor/', {
                    nombre, apellido, edad, ci, contacto, estado,
                });

                Swal.fire({
                    title: 'Vendedor agregado!',
                    text: 'Has agregado correctamente al vendedor.',
                    icon: 'success',
                    confirmButtonText: 'Aceptar'
                });
                setSuccessMessage('Vendedor agregado exitosamente!');
                setNombre("");
                setApellido("");
                setEdad("");
                setCi("");
                setContacto("");
                setEstado(false);
            } catch (error) {
                Swal.fire({
                    title: 'Error!',
                    text: error.response ? error.response.data.message : 'Hubo un problema al registrar al vendedor.',
                    icon: 'error',
                    confirmButtonText: 'Intentar de nuevo'
                });
                setSuccessMessage('Error al agregar el vendedor.');
            }
        }
    };

    const campo = (name, label, valor, cambiar, extra) => (
        <TextField label={label} fullWidth margin="dense" value={valor} onChange={(e) => cambiar(e.target.value)}
            error={!!errors[name]} helperText={errors[name]} {...extra} />
    );

    return pagina({ titulo: 'Agregar Vendedor', volver: handleCancel, textoVolver: 'Cancelar y volver', ancho: 560 },
        <Paper component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
            {campo('nombre', 'Nombre', nombre, setNombre)}
            {campo('apellido', 'Apellido', apellido, setApellido)}
            {campo('edad', 'Edad', edad, setEdad, { type: 'number' })}
            {campo('ci', 'Cédula de Identificación', ci, setCi)}
            {campo('contacto', 'Contacto', contacto, setContacto)}
            <FormControlLabel label="Estado" sx={{ display: 'flex', my: 1 }}
                control={<Checkbox checked={estado} onChange={(e) => setEstado(e.target.checked)} />} />
            <Button type="submit" variant="contained" fullWidth size="large">Agregar</Button>
            <Button variant="outlined" fullWidth onClick={handleCancel} sx={{ mt: 1 }}>Cancelar</Button>
            {successMessage && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} role="status">
                    {successMessage}
                </Typography>
            )}
        </Paper>);
};

export default VendedoresForm;
