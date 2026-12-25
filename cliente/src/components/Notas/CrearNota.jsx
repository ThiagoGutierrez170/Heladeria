import { useState, useEffect, useRef } from 'react';
import { useBorrador } from '../../hooks/useBorrador';
import { leerProductos, leerVendedores } from '../../api/notas';
import { Box, Button, MenuItem, Paper, TextField } from '@mui/material';
import {
    campoCantidad, cargando, disenoNota, falla, listaTarjetas, opciones, pagina, sumar, tarjetaProducto, unidades, vacio,
} from '../ui/vistas';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';

const CrearNota = () => {
    const [tipo, setTipo] = useState('helados');
    const [turno, setTurno] = useState('dia');
    const [vendedor, setVendedor] = useState('');
    const [playa, setPlaya] = useState('');
    const [catalogo, setCatalogo] = useState([]);
    const [vendedores, setVendedores] = useState([]);
    const [intentado, setIntentado] = useState(false);
    const [estadoCarga, setEstadoCarga] = useState('cargando');
    const [intento, setIntento] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const disponibles = useRef({ vendedores: new Set(), productos: new Set() });
    const borrador = useBorrador({
        operacion: 'crear',
        datos: {
            tipo, turno, vendedor, playa,
            cantidades: Object.fromEntries(catalogo.filter(item => item.cantidad_inicial !== '')
                .map(item => [item.helado_id, item.cantidad_inicial])),
        },
        aplicar: d => {
            setTipo(d.tipo);
            setTurno(d.turno);
            setVendedor(disponibles.current.vendedores.has(d.vendedor) ? d.vendedor : '');
            setPlaya(d.playa);
            setCatalogo(anterior => anterior.map(item => ({ ...item, cantidad_inicial: d.cantidades[item.helado_id] ?? '' })));
        },
    });
    const { acciones } = borrador;

    useEffect(() => {
        let vigente = true;
        const fetchData = async () => {
            if (await acciones.comprobar()) {
                if (!vigente) return;
                Swal.fire('Envío confirmado', 'La nota del envío anterior ya fue creada.', 'success');
                navigate('/notas-activas');
                return;
            }
            try {
                const [heladoResponse, vendedorResponse] = await Promise.all([
                    leerProductos('activo'),
                    leerVendedores()
                ]);
                if (!vigente) return;

                const heladosActivos = heladoResponse.data.map((helado) => ({
                    helado_id: helado._id,
                    tipo: helado.tipo,
                    nombre: helado.nombre,
                    imagen: helado.imagen,
                    cantidad_inicial: '', // CAMBIO: Inicializamos vacío para mejor UX
                }));
                
                setCatalogo(heladosActivos);
                setVendedores(vendedorResponse.data);
                setEstadoCarga('listo');
                disponibles.current = {
                    vendedores: new Set(vendedorResponse.data.map(v => v._id)),
                    productos: new Set(heladosActivos.map(h => h.helado_id)),
                };
                acciones.iniciar({ tipo: 'helados', turno: 'dia', vendedor: '', playa: '', cantidades: {} }, null,
                    d => (!d.vendedor || disponibles.current.vendedores.has(d.vendedor))
                        && Object.keys(d.cantidades).every(id => disponibles.current.productos.has(id)));
            } catch (error) {
                if (!vigente) return;
                setEstadoCarga('error');
                acciones.fallo(error);
                console.error("Error al cargar helados o vendedores:", error);
                Swal.fire('Error', 'No se pudieron cargar los datos.', 'error');
            }
        };
        fetchData();
        return () => { vigente = false; };
    }, [acciones, navigate, intento]);

    const compatibles = catalogo.filter(item => item.tipo === tipo);
    const cambiarTipo = (nuevoTipo) => {
        setTipo(nuevoTipo);
        setCatalogo(anterior => anterior.map(item => ({ ...item, cantidad_inicial: '' })));
    };

    const handleChangeCantidad = (id, cantidad) => {
        const cantidadNumerica = Number(cantidad);

        if (cantidad !== '' && (!Number.isSafeInteger(cantidadNumerica) || cantidadNumerica < 0)) {
            return;
        }

        setCatalogo(anterior => anterior.map(item => item.helado_id === id
            ? { ...item, cantidad_inicial: cantidad === '' ? '' : cantidadNumerica }
            : item));
    };

    // Convertimos los vacíos a 0 solo al momento de enviar
    const catalogoParaEnviar = compatibles.map(item => ({
        helado_id: item.helado_id,
        cantidad_inicial: item.cantidad_inicial === '' ? 0 : item.cantidad_inicial
    }));
    const validar = () => {
        const errores = {};
        if (!vendedor) errores.vendedor = 'Seleccione un vendedor';
        if (!playa) errores.playa = 'Seleccione una playa';
        // Validamos que al menos uno tenga cantidad > 0
        if (catalogoParaEnviar.every(item => item.cantidad_inicial === 0)) {
            errores.catalogo = 'Agregue cantidades para al menos un producto';
        }
        return errores;
    };
    // Los errores aparecen al intentar enviar y se van al corregir cada campo.
    const errors = intentado ? validar() : {};

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIntentado(true);

        if (Object.keys(validar()).length === 0) {
            setIsSubmitting(true);
            try {
                await acciones.enviar({
                    tipo, turno,
                    vendedor_id: vendedor,
                    playa,
                    catalogo: catalogoParaEnviar,
                    estado: 'activo',
                });

                await Swal.fire({
                    title: 'Nota creada!',
                    text: 'La nota de venta fue creada exitosamente.',
                    icon: 'success',
                    confirmButtonText: 'Aceptar'
                });
                navigate('/notas-activas');
            } catch (error) {
                console.error(error);
                Swal.fire({
                    title: 'Error!',
                    text: error.response?.data?.error || (!error.response && error.message) || 'Hubo un problema al crear la nota.',
                    icon: 'error',
                    confirmButtonText: 'Intentar de nuevo'
                });
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    const total = sumar(compatibles.map(item => item.cantidad_inicial));
    const elegidos = compatibles.filter(item => Number(item.cantidad_inicial) > 0).length;
    const problemas = Object.values(errors);

    const encabezados = (
        <Paper sx={{ p: 1.5, mb: 1.5, display: 'grid', gap: 1.5 }}>
            <TextField select fullWidth label="Vendedor" value={vendedor} onChange={e => setVendedor(e.target.value)}
                error={!!errors.vendedor} helperText={errors.vendedor}>
                {vendedores.map(v => <MenuItem key={v._id} value={v._id}>{v.nombre}</MenuItem>)}
            </TextField>
            {opciones({
                titulo: 'Playa', valor: playa, cambiar: setPlaya, columnas: 2, error: errors.playa,
                lista: ['San José', 'Mboi ka´e', 'San Isidro', 'Evento'].map(p => [p, p]),
            })}
            <Box display="grid" gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 14rem), 1fr))" gap={1}>
                {opciones({
                    titulo: 'Tipo', valor: tipo, cambiar: cambiarTipo, columnas: 2,
                    lista: [['helados', 'Helados'], ['golosinas', 'Golosinas']],
                })}
                {opciones({
                    titulo: 'Turno', valor: turno, cambiar: setTurno, columnas: 2,
                    lista: [['dia', 'Día'], ['noche', 'Noche']],
                })}
            </Box>
        </Paper>
    );

    const productos = estadoCarga === 'cargando' ? cargando('Cargando productos…')
        : estadoCarga === 'error' ? falla('No se pudieron cargar los datos.', () => {
            setEstadoCarga('cargando');
            setIntento(n => n + 1);
        })
            : compatibles.length === 0 ? vacio('No hay productos activos de este tipo.')
                : listaTarjetas('Cantidad inicial', compatibles.map(item => tarjetaProducto({
                    clave: item.helado_id, imagen: item.imagen, nombre: item.nombre,
                    resaltado: Number(item.cantidad_inicial) > 0,
                    control: campoCantidad({
                        etiqueta: 'Cantidad', nombre: item.nombre, valor: item.cantidad_inicial,
                        cambiar: valor => handleChangeCantidad(item.helado_id, valor),
                    }),
                })));

    return pagina({ titulo: 'Crear Nota de Venta', volver: () => navigate('/notas-activas'), textoVolver: 'Cancelar y volver' },
        <>
            {borrador.aviso}
            <form onSubmit={handleSubmit} noValidate>
                {disenoNota({
                    datos: encabezados,
                    contenido: productos,
                    resumen: `${elegidos} ${elegidos === 1 ? 'producto' : 'productos'} · ${unidades(total)}`,
                    error: problemas.length > 0 && problemas.join('. ') + '.',
                    accion: (
                        <Button type="submit" variant="contained" fullWidth size="large" disabled={isSubmitting}>
                            {isSubmitting ? 'Guardando...' : 'Crear Nota'}
                        </Button>
                    ),
                })}
            </form>
        </>);
};

export default CrearNota;