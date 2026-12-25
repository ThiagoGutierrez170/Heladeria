import { useState, useEffect } from 'react';
import { Button, Checkbox, FormControlLabel, Paper, TextField } from '@mui/material';
import { cargando, falla, pagina } from '../ui/vistas';
import api from '../../utils/api';
import { useParams, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';

const EditarVendedor = () => {
    const { id } = useParams();
    // Inicializamos con un objeto base para evitar errores de uncontrolled components
    const [vendedor, setVendedor] = useState({
        nombre: '',
        apellido: '',
        anioNacimiento: '',
        ci: '',
        estado: true
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchVendedor = async () => {
            try {
                const response = await api.get(`/vendedor/${id}`);
                setVendedor(response.data);
                setLoading(false);
            } catch (error) {
                console.error(error);
                setError(true);
                setLoading(false);
            }
        };
        fetchVendedor();
    }, [id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setVendedor({ ...vendedor, [name]: value });
    };

    const handleEstadoChange = (e) => {
        setVendedor({ ...vendedor, estado: e.target.checked });
    };

    const handleCancel = () => {
        navigate('/vendedores');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/vendedor/${id}`, vendedor);
            await Swal.fire('Éxito', 'El vendedor ha sido actualizado.', 'success');
            navigate('/vendedores');
        } catch (error) {
            console.error(error);
            Swal.fire('Error', 'Hubo un problema al actualizar el vendedor.', 'error');
        }
    };

    const cabecera = { titulo: 'Editar Vendedor', volver: handleCancel, textoVolver: 'Cancelar y volver', ancho: 560 };
    if (loading) return pagina(cabecera, cargando('Cargando vendedor…'));
    if (error) return pagina(cabecera, falla('Error al cargar los datos del vendedor. Intente nuevamente.'));

    const campo = (name, label, extra) => (
        <TextField fullWidth margin="dense" label={label} name={name} value={vendedor[name] ?? ''} onChange={handleChange}
            required {...extra} />
    );

    return pagina(cabecera,
        <Paper component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
            {campo('nombre', 'Nombre')}
            {campo('apellido', 'Apellido')}
            {campo('anioNacimiento', 'Año de nacimiento (opcional)', {
                type: 'number', required: false,
                inputProps: { inputMode: 'numeric', min: 1900, max: new Date().getFullYear() },
            })}
            {campo('ci', 'C.I.')}
            <FormControlLabel label={vendedor.estado ? 'Activo' : 'Inactivo'} sx={{ display: 'flex', my: 1 }}
                control={<Checkbox checked={!!vendedor.estado} onChange={handleEstadoChange} name="estado" />} />
            <Button type="submit" variant="contained" fullWidth size="large">Actualizar</Button>
            <Button variant="outlined" fullWidth onClick={handleCancel} sx={{ mt: 1 }}>Cancelar</Button>
        </Paper>);
};

export default EditarVendedor;