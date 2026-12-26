import { useState, useEffect } from 'react';
import { Button, Checkbox, FormControlLabel, Paper, TextField, Typography } from '@mui/material';
import { pagina } from '../ui/vistas';
//import axios from 'axios';
import api from '../../utils/api';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { formatearPrecio, propsPrecio, validarPrecios } from '../../utils/precios';

const EditarHelado = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [helado, setHelado] = useState({
        nombre: '',
        imagen: '',
        costo: '',
        precioBase: '',
        precioVenta: '',
        tipo: '',
        estado: true,
    });

    const [errors, setErrors] = useState({});

    useEffect(() => {
        const obtenerHelado = async () => {
            try {
                const response = await api.get(`/helado/${id}`);
                const { costo, precioBase, precioVenta } = response.data;
                setHelado({ ...response.data, costo: formatearPrecio(costo),
                    precioBase: formatearPrecio(precioBase), precioVenta: formatearPrecio(precioVenta) });
            } catch (error) {
                console.error('Error al obtener el helado:', error);
            }
        };
        obtenerHelado();
    }, [id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setHelado({ ...helado, [name]: value });
    };

    const handleEstadoChange = (e) => {
        setHelado({ ...helado, estado: e.target.checked });
    };

    const cambiarPrecio = (name, valor) => setHelado(previo => ({ ...previo, [name]: valor }));
    const avisarPrecio = (name, mensaje) => setErrors(previos => ({ ...previos, [name]: mensaje }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { errores, precios } = validarPrecios(helado);
        if (!helado.nombre) errores.nombre = 'Por favor proporciona nombre del producto';
        if (!helado.imagen) errores.imagen = 'Por favor proporciona url de imagen';
        setErrors(errores);
        if (Object.keys(errores).length > 0) return;
        try {
            const { nombre, imagen, estado } = helado;
            await api.put(`/helado/${id}`, { nombre, imagen, ...precios, estado });
            Swal.fire('Éxito', 'El helado ha sido actualizado.', 'success');
            navigate('/helados');
        } catch (error) {
            Swal.fire('Error', error.response?.data?.error || 'Hubo un problema al actualizar el helado.', 'error');
        }
    };

    const handleCancel = () => {
        navigate('/helados');
    };

    const campo = (name, label, extra) => (
        <TextField fullWidth margin="dense" label={label} name={name} value={helado[name]} onChange={handleChange}
            error={!!errors[name]} helperText={errors[name]} required {...extra} />
    );
    const precio = (name, label) => campo(name, label, propsPrecio(helado[name], cambiarPrecio, avisarPrecio));

    return pagina({ titulo: 'Editar producto', volver: handleCancel, textoVolver: 'Cancelar y volver', ancho: 560 },
        <Paper component="form" onSubmit={handleSubmit} noValidate sx={{ p: 2 }}>
            {campo('nombre', 'Nombre')}
            {campo('imagen', 'Imagen URL')}
            {precio('costo', 'Costo')}
            {precio('precioBase', 'Precio Base')}
            {precio('precioVenta', 'Precio Venta')}
            <Typography sx={{ mt: 1 }}>Tipo: {helado.tipo}</Typography>
            <FormControlLabel label="Estado" sx={{ display: 'flex', my: 1 }}
                control={<Checkbox checked={helado.estado} onChange={handleEstadoChange} />} />
            <Button type="submit" variant="contained" fullWidth size="large">Actualizar</Button>
            <Button variant="outlined" fullWidth onClick={handleCancel} sx={{ mt: 1 }}>Cancelar</Button>
        </Paper>);
};

export default EditarHelado;
