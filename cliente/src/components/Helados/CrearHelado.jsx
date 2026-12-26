import { useState } from 'react';
import { Button, Checkbox, FormControlLabel, MenuItem, Paper, TextField } from '@mui/material';
import { pagina } from '../ui/vistas';
import Swal from 'sweetalert2';
//import axios from 'axios';
import api from '../../utils/api';
import { propsPrecio, validarPrecios } from '../../utils/precios';
import { useNavigate } from 'react-router-dom';

const CrearHelado = () => {
    const [datosFormulario, setDatosFormulario] = useState({
        nombre: '',
        imagen: '',
        costo: '',
        precioBase: '',
        precioVenta: '',
        tipo: 'helados',
        estado: true,
    });

    const [errors, setErrors] = useState({});
    const navigate = useNavigate();

    const labels = {
        nombre: 'Nombre del producto',
        imagen: 'URL de Imagen',
        costo: 'Costo',
        precioBase: 'Precio Base',
        precioVenta: 'Precio de Venta',
        tipo: 'Tipo',
    };

    const manejarCambio = (e) => {
        const { name, value, type, checked } = e.target;
        setDatosFormulario({
            ...datosFormulario,
            [name]: type === 'checkbox' ? checked : value,
        });
    };

    const cambiarPrecio = (name, valor) => setDatosFormulario(datos => ({ ...datos, [name]: valor }));
    const avisarPrecio = (name, mensaje) => setErrors(previos => ({ ...previos, [name]: mensaje }));

    const manejarEnvio = async (e) => {
        e.preventDefault();

        const { errores, precios } = validarPrecios(datosFormulario);
        const newErrors = { ...errores };
        ['nombre', 'imagen', 'tipo'].forEach((field) => {
            if (!datosFormulario[field]) {
                newErrors[field] = `Por favor proporciona ${labels[field].toLowerCase()}`;
            }
        });

        setErrors(newErrors);

        if (Object.keys(newErrors).length === 0) {
            try {
                await api.post('/helado', { ...datosFormulario, ...precios });
                Swal.fire('Producto agregado!', 'Has agregado correctamente el producto.', 'success');
                setDatosFormulario({
                    nombre: '',
                    imagen: '',
                    costo: '',
                    precioBase: '',
                    precioVenta: '',
                    tipo: 'helados',
                    estado: true,
                });
                navigate('/helados');
            } catch (error) {
                Swal.fire('Error!', error.response?.data?.error || 'Hubo un problema al registrar el helado.', 'error');
            }
        }
    };

    const handleCancel = () => {
        navigate('/helados');
    };

    return pagina({ titulo: 'Agregar producto', volver: handleCancel, textoVolver: 'Cancelar y volver', ancho: 560 },
        <Paper component="form" onSubmit={manejarEnvio} noValidate sx={{ p: 2 }}>
            {['nombre', 'imagen', 'costo', 'precioBase', 'precioVenta'].map((field) => (
                <TextField
                    key={field}
                    label={labels[field]}
                    fullWidth
                    name={field}
                    value={datosFormulario[field]}
                    onChange={manejarCambio}
                    error={!!errors[field]}
                    helperText={errors[field]}
                    margin="dense"
                    {...(['costo', 'precioBase', 'precioVenta'].includes(field)
                        ? propsPrecio(datosFormulario[field], cambiarPrecio, avisarPrecio) : {})}
                />
            ))}
            <TextField select fullWidth margin="dense" label="Tipo" name="tipo" value={datosFormulario.tipo} onChange={manejarCambio}>
                <MenuItem value="helados">Helados</MenuItem>
                <MenuItem value="golosinas">Golosinas</MenuItem>
            </TextField>
            <FormControlLabel label="Estado" sx={{ display: 'flex', my: 1 }}
                control={<Checkbox checked={datosFormulario.estado} onChange={manejarCambio} name="estado" />} />
            <Button type="submit" variant="contained" fullWidth size="large">Agregar</Button>
            <Button variant="outlined" fullWidth onClick={handleCancel} sx={{ mt: 1 }}>Cancelar</Button>
        </Paper>);
};

export default CrearHelado;
