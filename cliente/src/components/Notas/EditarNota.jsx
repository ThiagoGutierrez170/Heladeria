import { useBorrador } from '../../hooks/useBorrador';
import { leerNotaActiva, leerProductos, leerVendedores } from '../../api/notas';
import { formatearFecha } from '../../utils/formatearFecha';
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
    Container, Typography, TextField, Button, MenuItem, 
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Box, CircularProgress
} from '@mui/material';
import Swal from 'sweetalert2';

// Solo los campos que el operador puede cambiar.
function valoresEditables(nota, catalogo, recargas) {
    return {
        vendedor: nota.vendedor, playa: nota.playa, clima: nota.clima, turno: nota.turno,
        iniciales: Object.fromEntries(catalogo.filter(item => item.cantidad_inicial !== '')
            .map(item => [item.helado_id, item.cantidad_inicial])),
        recargas: Object.fromEntries(recargas.flatMap(r => r.productos.map(p => [r._id + ':' + p.helado_id, p.cantidad]))),
    };
}

const EditarNota = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [nota, setNota] = useState({
        playa: '',
        clima: '',
        vendedor: '',
        turno: '', tipo: '',
    });

    const [catalogoExtendido, setCatalogoExtendido] = useState([]);
    const [vendedores, setVendedores] = useState([]);
    const [recargas, setRecargas] = useState([]);
    
    const opcionesPlaya = ['San José', 'Mboi ka´e', 'San Isidro', 'Evento'];
    const opcionesClima = ['soleado', 'despejado', 'nublado', 'lluvia', 'tormenta'];

    const disponibles = useRef({ vendedores: new Set(), productos: new Set() });
    const borrador = useBorrador({
        operacion: 'editar', id,
        datos: valoresEditables(nota, catalogoExtendido, recargas),
        aplicar: d => {
            const vendedor = disponibles.current.vendedores.has(d.vendedor) ? d.vendedor : '';
            setNota(anterior => ({ ...anterior, vendedor, playa: d.playa, clima: d.clima, turno: d.turno }));
            setCatalogoExtendido(anterior => anterior.map(item => ({ ...item, cantidad_inicial: d.iniciales[item.helado_id] ?? '' })));
            setRecargas(anterior => anterior.map(r => ({ ...r, productos: r.productos.map(
                p => ({ ...p, cantidad: d.recargas[r._id + ':' + p.helado_id] ?? p.cantidad })) })));
        },
    });
    const { acciones } = borrador;

    useEffect(() => {
        let vigente = true;
        const fetchData = async () => {
            if (await acciones.comprobar()) {
                if (!vigente) return;
                Swal.fire('Envío confirmado', 'Los cambios del envío anterior ya se guardaron.', 'success');
                navigate('/notas-activas');
                return;
            }
            try {
                const [notaRes, heladosRes, vendRes] = await Promise.all([
                    leerNotaActiva(id, 'edicion'),
                    leerProductos(true),
                    leerVendedores()
                ]);
                if (!vigente) return;

                const notaData = notaRes.data;
                const compatibles = heladosRes.data.filter(p => p.tipo === notaData.tipo);
                const anteriores = notaData.catalogo.map(item => item.helado_id)
                    .filter(p => p && !compatibles.some(activo => activo._id === p._id));
                const todosLosHelados = [...compatibles, ...anteriores];
                const listaVendedores = vendRes.data;

                // 1. Datos Generales
                const vendedorId = notaData.vendedor_id ? notaData.vendedor_id._id : '';
                const vendedorValido = listaVendedores.some(v => v._id === vendedorId) ? vendedorId : '';

                const cabecera = {
                    playa: notaData.playa || '',
                    clima: notaData.clima || '',
                    vendedor: vendedorValido,
                    revision: notaData.revision, turno: notaData.turno, tipo: notaData.tipo,
                };
                setNota(cabecera);

                setVendedores(listaVendedores);
                setRecargas(notaData.recargas);

                // 2. Fusión de Catálogos
                const catalogoFusionado = todosLosHelados.map(helado => {
                    const itemEnNota = notaData.catalogo.find(item => {
                        const idEnNota = item.helado_id._id || item.helado_id;
                        return String(idEnNota) === String(helado._id);
                    });

                    return {
                        helado_id: helado._id,
                        nombre: helado.nombre,
                        imagen: helado.imagen,
                        cantidad_inicial: itemEnNota?.cantidad_inicial > 0 ? itemEnNota.cantidad_inicial : ''
                    };
                });

                setCatalogoExtendido(catalogoFusionado);
                disponibles.current = {
                    vendedores: new Set(listaVendedores.map(v => v._id)),
                    productos: new Set(catalogoFusionado.map(item => item.helado_id)),
                };
                acciones.iniciar(valoresEditables(cabecera, catalogoFusionado, notaData.recargas), notaData.revision,
                    d => (!d.vendedor || disponibles.current.vendedores.has(d.vendedor))
                        && Object.keys(d.iniciales).every(k => disponibles.current.productos.has(k)));

            } catch (error) {
                if (!vigente) return;
                acciones.fallo(error);
                console.error('Error al cargar datos:', error);
                Swal.fire('Error', 'No se pudieron cargar los datos.', 'error');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        return () => { vigente = false; };
    }, [id, acciones, navigate]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setNota({ ...nota, [name]: value });
    };

    // Manejo de Cantidad Inicial
    const handleCantidadChange = (heladoId, nuevaCantidad) => {
        const valorNumerico = Number(nuevaCantidad);
        let valorFinal = '';
        if (nuevaCantidad !== '') {
            if (!Number.isSafeInteger(valorNumerico) || valorNumerico < 0) return;
            valorFinal = valorNumerico;
        }

        setCatalogoExtendido(prev => prev.map(item => {
            if (item.helado_id === heladoId) {
                return { ...item, cantidad_inicial: valorFinal };
            }
            return item;
        }));
    };

    // Corrige una cantidad sin cambiar la identidad ni la fecha de la recarga.
    const handleRecargaChange = (recargaId, heladoId, valor) => {
        if (valor !== '' && (!Number.isSafeInteger(Number(valor)) || Number(valor) < 0)) return;
        const cantidad = valor === '' ? '' : Number(valor);
        setRecargas(prev => prev.map(r => r._id !== recargaId ? r : {
            ...r,
            productos: r.productos.map(p => p.helado_id === heladoId ? { ...p, cantidad } : p)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!nota.playa || !nota.clima || !nota.vendedor) {
            Swal.fire('Atención', 'Por favor completa todos los datos generales.', 'warning');
            return;
        }

        if (recargas.some(r => r.productos.some(p => p.cantidad === ''))) {
            Swal.fire('Atención', 'Complete las cantidades de las recargas. Use 0 para anular una entrega.', 'warning');
            return;
        }

        const payload = {
            vendedor_id: nota.vendedor,
            playa: nota.playa,
            clima: nota.clima,
            turno: nota.turno,
            catalogoNuevosDatos: catalogoExtendido.map(item => ({
                helado_id: item.helado_id,
                cantidad_inicial: item.cantidad_inicial === '' ? 0 : item.cantidad_inicial
            })),
            correcciones: recargas.flatMap(r => r.productos.map(
                p => ({ recarga_id: r._id, helado_id: p.helado_id, cantidad: p.cantidad })))
        };

        try {
            await acciones.enviar(payload, nota.revision);
            await Swal.fire('Actualizado', 'La nota y sus recargas se han actualizado correctamente.', 'success');
            navigate('/notas-activas');
        } catch (error) {
            console.error(error);
            const msg = error.response?.data?.error || error.message;
            Swal.fire('Error', msg, 'error');
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" align="center" gutterBottom color="text.primary">
                Editar Nota Activa
            </Typography>
            {borrador.aviso}
            <form onSubmit={handleSubmit}>
                <Paper sx={{ p: 3, mb: 3 }}>
                    <Typography variant="h6" gutterBottom>Datos generales · {nota.tipo}</Typography>
                    <Box display="flex" gap={2} flexDirection={{ xs: 'column', sm: 'row' }}>
                        <TextField
                            select
                            label="Vendedor"
                            name="vendedor"
                            value={nota.vendedor}
                            onChange={handleInputChange}
                            fullWidth
                        >
                            {vendedores.map((v) => (
                                <MenuItem key={v._id} value={v._id}>{v.nombre} {v.apellido}</MenuItem>
                            ))}
                        </TextField>

                        <TextField
                            select
                            label="Playa"
                            name="playa"
                            value={nota.playa}
                            onChange={handleInputChange}
                            fullWidth
                        >
                            {opcionesPlaya.map((op) => <MenuItem key={op} value={op}>{op}</MenuItem>)}
                        </TextField>

                        <TextField
                            select
                            label="Clima"
                            name="clima"
                            value={nota.clima}
                            onChange={handleInputChange}
                            fullWidth
                        >
                            {opcionesClima.map((op) => <MenuItem key={op} value={op}>{op}</MenuItem>)}
                        </TextField>
                        <TextField fullWidth select label="Turno" name="turno" value={nota.turno} onChange={handleInputChange}>
                            <MenuItem value="dia">Día</MenuItem>
                            <MenuItem value="noche">Noche</MenuItem>
                        </TextField>
                    </Box>
                </Paper>

                <Paper sx={{ p: 2, mb: 3 }}>
                    <Typography variant="h6" gutterBottom>
                        Cantidades iniciales
                    </Typography>
                    <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell align="center" sx={{ width: 60 }}><strong>Imagen</strong></TableCell>
                                    <TableCell sx={{ minWidth: 80 }}><strong>Producto</strong></TableCell>
                                    
                                    <TableCell 
                                        align="center" 
                                        sx={{ 
                                            minWidth: 110, // Garantiza espacio para el input en móviles
                                            width: 150 
                                        }}
                                    >
                                        <strong>Cant. Inicial</strong>
                                    </TableCell>

                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {catalogoExtendido.map((item) => (
                                    <TableRow key={item.helado_id} hover>
                                        <TableCell align="center">
                                            <img 
                                                src={item.imagen} 
                                                alt={item.nombre} 
                                                style={{ width: 45, height: 45, objectFit: 'cover', borderRadius: 4 }} 
                                            />
                                        </TableCell>
                                        <TableCell sx={{ verticalAlign: 'middle' }}>
                                            {item.nombre}
                                        </TableCell>
                                        
                                        {/* Celda de Cantidad Inicial optimizada */}
                                        <TableCell align="center" sx={{ verticalAlign: 'middle' }}>
                                            <TextField
                                                type="number"
                                                size="small"
                                                variant="outlined"
                                                value={item.cantidad_inicial}
                                                onChange={(e) => handleCantidadChange(item.helado_id, e.target.value)}
                                                placeholder="0"
                                                // Aumentamos el padding interno del input para que sea más fácil tocarlo
                                                inputProps={{ 
                                                    min: 0, 
                                                    style: { 
                                                        textAlign: 'center',
                                                        padding: '6px 4px' 
                                                    } 
                                                }}
                                                sx={{ 
                                                    backgroundColor: '#fff',
                                                    maxWidth: '80px' // Evita que el input sea absurdamente gigante si hay espacio
                                                }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>

                {recargas.length > 0 && (
                    <Paper sx={{ p: 2, mb: 3 }}>
                        <Typography variant="h6" gutterBottom>Corregir recargas</Typography>
                        {recargas.map((recarga, i) => (
                            <Box component="fieldset" key={recarga._id} sx={{ border: '1px solid #ddd', borderRadius: 1, mb: 2, minWidth: 0 }}>
                                <Typography component="legend" variant="subtitle2">
                                    Recarga {i + 1} · {formatearFecha(recarga.fecha)}
                                </Typography>
                                {recarga.productos.map(p => {
                                    const nombre = catalogoExtendido.find(h => h.helado_id === p.helado_id)?.nombre ?? 'Producto';
                                    return (
                                    <Box key={p.helado_id} display="flex" alignItems="center" justifyContent="space-between" gap={2} py={0.5}>
                                        <Typography>{nombre}</Typography>
                                        <TextField
                                            type="number"
                                            size="small"
                                            value={p.cantidad}
                                            onChange={(ev) => handleRecargaChange(recarga._id, p.helado_id, ev.target.value)}
                                            inputProps={{
                                                min: 0, step: 1,
                                                'aria-label': `Recarga ${i + 1}, ${nombre}`,
                                                style: { textAlign: 'center', fontSize: '16px' }
                                            }}
                                            sx={{ width: 90, flexShrink: 0 }}
                                        />
                                    </Box>
                                    );
                                })}
                            </Box>
                        ))}
                    </Paper>
                )}

                <Box display="flex" gap={2} justifyContent="flex-end">
                    <Button variant="outlined" color="secondary" size="large" onClick={() => navigate(-1)}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="contained" color="primary" size="large">
                        Guardar Cambios
                    </Button>
                </Box>
            </form>
        </Container>
    );
};

export default EditarNota;