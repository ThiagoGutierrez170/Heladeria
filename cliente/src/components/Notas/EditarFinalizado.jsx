import { useOperacionNota } from '../../utils/useOperacionNota';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Button, Paper, Typography } from '@mui/material';
import { campoCantidad, cargando, falla, listaTarjetas, pagina, secundario, tarjetaProducto, vacio } from '../ui/vistas';
import Swal from 'sweetalert2';

const EditarFinalizado = () => {
    const { id } = useParams(); // Obtén el ID de la nota desde la URL
    const navigate = useNavigate();
    const [revision, setRevision] = useState(null);
    const enviar = useOperacionNota(id);
    const [detallesGanancias, setDetallesGanancias] = useState([]);
    const [errors, setErrors] = useState({});
    const [isEditing, setIsEditing] = useState(false); // Para activar el modo de edición
    const [selectedHelado, setSelectedHelado] = useState(null); // Para almacenar el helado seleccionado
    const [estado, setEstado] = useState('cargando');
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        const fetchNota = async () => {
            try {
                const response = await api.get(`/nota/finalizadas/${id}/detalle`);
                const { detallesGanancias } = response.data; // Ya no necesitamos las ganancias aquí
                setRevision(response.data.revision);
                setDetallesGanancias(detallesGanancias);
                setEstado('listo');
            } catch (error) {
                console.error('Error al cargar el detalle de la nota:', error);
                setEstado('error');
            }
        };
        fetchNota();
    }, [id, intento]);

    const handleEdit = (helado) => {
        setSelectedHelado({ ...helado }); // Asegurarse de que el objeto esté bien copiado
        setIsEditing(true);
    };

    const cambiarCantidad = value => setSelectedHelado(prevState => ({ ...prevState, cantidadVendida: value }));

    const handleSave = async () => {
        const newErrors = {};

        // Validación
        const vendidas = Number(selectedHelado.cantidadVendida);
        if (selectedHelado.cantidadVendida === '' || !Number.isSafeInteger(vendidas) || vendidas < 0) newErrors.cantidadVendida = 'Ingrese un entero desde cero';
        if (selectedHelado.cantidadVendida > selectedHelado.cantidadOriginal) {
            newErrors.cantidadVendida = 'La cantidad vendida no puede superar la cantidad entregada';
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length === 0) {
            // Verifica el valor de selectedHelado.helado_id
            if (!selectedHelado.helado_id) {
                console.error("El ID del helado no está definido");
                Swal.fire('Error', 'No se encontró el ID del helado', 'error');
                return;
            }

            try {
                // Hacer PUT con la información correcta
                await enviar(`/nota/finalizadas/${id}`, {
                    heladoId: selectedHelado.helado_id,  // Aquí se debe enviar el id del helado
                    cantidadVendida: vendidas
                }, revision);

                Swal.fire('Guardado', 'La cantidad vendida ha sido actualizada con éxito', 'success');
                setIsEditing(false);
                setSelectedHelado(null);

                // Volver a cargar los detalles de la nota
                const response = await api.get(`/nota/finalizadas/${id}/detalle`);
                setRevision(response.data.revision);
                setDetallesGanancias(response.data.detallesGanancias);

            } catch (error) {
                console.error('Error al guardar:', error.response ? error.response.data : error.message);
                Swal.fire('Error', error.response?.data?.error || error.message, 'error');
            }
        }
    };

    const handleCancel = () => {
        setIsEditing(false);
        setSelectedHelado(null);
    };

    const tarjetas = detallesGanancias.map(helado => tarjetaProducto({
        clave: helado.helado_id, imagen: helado.imagen, nombre: helado.nombre,
        detalle: secundario('Vendidas: ' + helado.cantidadVendida),
        control: <Button variant="outlined" onClick={() => handleEdit(helado)} sx={{ flexShrink: 0 }}>Editar</Button>,
    }));

    const edicion = isEditing && (
        <Paper sx={{ p: 1.5 }}>
            <Typography variant="h6" component="h2" gutterBottom>
                Editar Cantidad Vendida de: {selectedHelado.nombre}
            </Typography>
            {campoCantidad({
                etiqueta: 'Cantidad Vendida', nombre: 'Cantidad Vendida', campo: 'cantidadVendida',
                valor: selectedHelado.cantidadVendida, cambiar: cambiarCantidad,
                error: !!errors.cantidadVendida, maximo: selectedHelado.cantidadOriginal,
            })}
            {errors.cantidadVendida && secundario(errors.cantidadVendida, true)}
            <Button variant="contained" fullWidth onClick={handleSave} sx={{ mt: 2 }}>Guardar Cambios</Button>
            <Button variant="outlined" fullWidth onClick={handleCancel} sx={{ mt: 1 }}>Cancelar</Button>
        </Paper>
    );

    const contenido = estado === 'cargando' ? cargando('Cargando nota…')
        : estado === 'error' ? falla('No se pudo cargar la nota.', () => { setEstado('cargando'); setIntento(n => n + 1); })
            : detallesGanancias.length === 0 ? vacio('La nota no tiene productos.')
                : listaTarjetas('Productos', tarjetas);

    return pagina({ titulo: 'Editar Nota Finalizada', volver: () => navigate(-1), ancho: 900 }, edicion || contenido);
};

export default EditarFinalizado;
