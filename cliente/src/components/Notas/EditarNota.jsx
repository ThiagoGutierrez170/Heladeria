import { useBorrador } from '../../hooks/useBorrador';
import { leerNotaActiva, leerProductos, leerVendedores } from '../../api/notas';
import { formatearFecha } from '../../utils/formatearFecha';
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, MenuItem, Paper, TextField, Typography } from '@mui/material';
import {
    campoCantidad, cargando, disenoNota, falla, listaTarjetas, opciones, pagina, sumar, tarjetaProducto, unidades, vacio,
} from '../ui/vistas';
import Swal from 'sweetalert2';

// Solo los campos que el operador puede cambiar.
function valoresEditables(nota, catalogo, recargas) {
    return {
        vendedor: nota.vendedor, playa: nota.playa, turno: nota.turno,
        iniciales: Object.fromEntries(catalogo.filter(item => item.cantidad_inicial !== '')
            .map(item => [item.helado_id, item.cantidad_inicial])),
        recargas: Object.fromEntries(recargas.flatMap(r => r.productos.map(p => [r._id + ':' + p.helado_id, p.cantidad]))),
    };
}

const EditarNota = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [falloCarga, setFalloCarga] = useState(false);
    const [intento, setIntento] = useState(0);
    const [nota, setNota] = useState({
        playa: '',
        vendedor: '',
        turno: '', tipo: '',
    });

    const [catalogoExtendido, setCatalogoExtendido] = useState([]);
    const [vendedores, setVendedores] = useState([]);
    const [recargas, setRecargas] = useState([]);
    
    const opcionesPlaya = ['San José', 'Mboi ka´e', 'San Isidro', 'Evento'];
    const disponibles = useRef({ vendedores: new Set(), productos: new Set() });
    const borrador = useBorrador({
        operacion: 'editar', id,
        datos: valoresEditables(nota, catalogoExtendido, recargas),
        aplicar: d => {
            const vendedor = disponibles.current.vendedores.has(d.vendedor) ? d.vendedor : '';
            setNota(anterior => ({ ...anterior, vendedor, playa: d.playa, turno: d.turno }));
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
                setFalloCarga(true);
                acciones.fallo(error);
                console.error('Error al cargar datos:', error);
                Swal.fire('Error', 'No se pudieron cargar los datos.', 'error');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        return () => { vigente = false; };
    }, [id, acciones, navigate, intento]);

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

        if (!nota.playa || !nota.vendedor) {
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

    const volver = () => navigate(-1);
    const cabecera = { titulo: 'Editar Nota Activa', volver, textoVolver: 'Cancelar y volver' };

    if (loading) return pagina(cabecera, cargando('Cargando nota…'));
    if (falloCarga) {
        return pagina(cabecera, <>
            {borrador.aviso}
            {falla('No se pudieron cargar los datos.', () => { setFalloCarga(false); setLoading(true); setIntento(n => n + 1); })}
        </>);
    }

    const cambiarCampo = name => value => handleInputChange({ target: { name, value } });
    const encabezados = (
        <Paper sx={{ p: 1.5, mb: 1.5, display: 'grid', gap: 1.5 }}>
            <Typography variant="subtitle2" color="text.secondary">
                Datos generales · {nota.tipo === 'golosinas' ? 'Golosinas' : 'Helados'}
            </Typography>
            <TextField select fullWidth label="Vendedor" name="vendedor" value={nota.vendedor} onChange={handleInputChange}>
                {vendedores.map(v => <MenuItem key={v._id} value={v._id}>{v.nombre} {v.apellido}</MenuItem>)}
            </TextField>
            {opciones({
                titulo: 'Playa', valor: nota.playa, cambiar: cambiarCampo('playa'), columnas: 2,
                lista: opcionesPlaya.map(p => [p, p]),
            })}
            {opciones({
                titulo: 'Turno', valor: nota.turno, cambiar: cambiarCampo('turno'), columnas: 2,
                lista: [['dia', 'Día'], ['noche', 'Noche']],
            })}
        </Paper>
    );

    const iniciales = catalogoExtendido.map(item => tarjetaProducto({
        clave: item.helado_id, imagen: item.imagen, nombre: item.nombre,
        resaltado: Number(item.cantidad_inicial) > 0,
        control: campoCantidad({
            etiqueta: 'Inicial', nombre: item.nombre, valor: item.cantidad_inicial,
            cambiar: valor => handleCantidadChange(item.helado_id, valor),
        }),
    }));

    const correcciones = recargas.length > 0 && (
        <Box component="section">
            <Typography variant="subtitle2" component="h2" color="text.secondary" sx={{ mb: 1 }}>Corregir recargas</Typography>
            {recargas.map((recarga, i) => (
                <Paper component="fieldset" key={recarga._id} sx={{ m: 0, mb: 1.5, p: 1, minWidth: 0 }}>
                    <Typography component="legend" variant="subtitle2" sx={{ px: 0.5 }}>
                        Recarga {i + 1} · {formatearFecha(recarga.fecha)}
                    </Typography>
                    {recarga.productos.map(p => {
                        const nombre = catalogoExtendido.find(h => h.helado_id === p.helado_id)?.nombre ?? 'Producto';
                        return (
                            <Box key={p.helado_id} display="flex" flexWrap="wrap" alignItems="center" justifyContent="flex-end" gap={1} py={0.5}>
                                <Typography fontWeight={600} sx={{ flex: '1 1 8rem', minWidth: 0, overflowWrap: 'anywhere' }}>{nombre}</Typography>
                                {campoCantidad({
                                    etiqueta: 'Entrega', nombre: `Recarga ${i + 1}, ${nombre}`, valor: p.cantidad,
                                    error: p.cantidad === '',
                                    cambiar: valor => handleRecargaChange(recarga._id, p.helado_id, valor),
                                })}
                            </Box>
                        );
                    })}
                </Paper>
            ))}
        </Box>
    );

    const inicial = sumar(catalogoExtendido.map(item => item.cantidad_inicial));
    const recargado = sumar(recargas.flatMap(r => r.productos.map(p => p.cantidad)));

    return pagina(cabecera,
        <>
            {borrador.aviso}
            <form onSubmit={handleSubmit} noValidate>
                {disenoNota({
                    datos: encabezados,
                    contenido: <>
                        {iniciales.length > 0
                            ? listaTarjetas('Cantidades iniciales', iniciales)
                            : vacio('No hay productos disponibles para esta nota.')}
                        {correcciones}
                    </>,
                    resumen: 'Inicial: ' + unidades(inicial) + (recargas.length > 0 ? ' · Recargado: ' + unidades(recargado) : ''),
                    accion: <Button type="submit" variant="contained" fullWidth size="large">Guardar Cambios</Button>,
                })}
            </form>
        </>);
};

export default EditarNota;