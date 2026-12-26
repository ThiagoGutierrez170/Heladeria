/* eslint-disable react/display-name */
import React, { lazy, Suspense, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Box, Button, CircularProgress, IconButton, Pagination, Paper, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { cargando, falla, miniatura, pagina, vacio } from '../ui/vistas';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import api from '../../utils/api';
import { enGuaranies } from '../../utils/precios';
import { useNavigate } from 'react-router-dom';
import InfoIcon from '@mui/icons-material/Info';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import Swal from 'sweetalert2';
const HeladoDetalles = lazy(() => import('./HeladoDetalle'));


// Componente de Botones de Acción
const ActionButtons = React.memo(({ onEdit, onDelete, onInfo, usuarioRol }) => (
    <Box sx={{ display: 'flex', flexShrink: 0 }}>
        <IconButton onClick={onInfo} aria-label="Información">
            <InfoIcon />
        </IconButton>
        
        <IconButton color="primary" onClick={onEdit} aria-label="Editar">
            <EditIcon />
        </IconButton>
        
        {usuarioRol === 'administrador' && (
            <IconButton color="error" onClick={onDelete} aria-label="Eliminar">
                <DeleteIcon />
            </IconButton>
        )}
    </Box>
));

// Componente Principal
const ListaHelados = ({ usuarioRol }) => {
    const theme = useTheme();
    // La grilla de escritorio necesita unos 1000px; por debajo se muestran tarjetas.
    const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
    const [helados, setHelados] = useState([]);
    const [loading, setLoading] = useState(true);
    const [terminoBusqueda, setTerminoBusqueda] = useState('');
    const [heladosFiltrados, setHeladosFiltrados] = useState([]);
    const [openInfoModal, setOpenInfoModal] = useState(false);
    const [fallo, setFallo] = useState(false);
    const [paginaActual, setPaginaActual] = useState(1);
    const [selectedHelado, setSelectedHelado] = useState(null);
    const gridRef = useRef(null);
    const navigate = useNavigate();


    // Función de obtención de helados (Sin paginación en el frontend)
    const obtenerHelados = useCallback(async () => {
        setLoading(true);
        setFallo(false);
        try {
            const response = await api.get(`/helado/`); 
            setHelados(response.data);
            setHeladosFiltrados(response.data);
        } catch (error) {
            console.error('Error al obtener los helados:', error);
            setFallo(true);
            if (!error.message.includes('canceled')) {
                Swal.fire('Error', 'Error al obtener los productos. Intente nuevamente.', 'error');
            }
        } finally {
            setLoading(false);
        }
    }, []); 

    useEffect(() => {
        obtenerHelados();
    }, [obtenerHelados]);

    // Lógica de filtrado
    useEffect(() => {
        const filtrarHelados = () => {
            const filtrados = helados.filter((helado) =>
                helado.nombre.toLowerCase().includes(terminoBusqueda.toLowerCase())
            );
            setHeladosFiltrados(filtrados);
        };
        filtrarHelados();
    }, [terminoBusqueda, helados]);

    // Manejadores de Acción
    
    const handleDelete = useCallback(async (heladoId) => {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: "La eliminación de este producto es definitiva.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar!',
            cancelButtonText: 'Cancelar',
        });
        if (result.isConfirmed) {
            try {
                await api.delete(`/helado/${heladoId}`); 
                
                setHelados(prev => prev.filter(helado => helado._id !== heladoId));
                Swal.fire('Eliminado!', 'El producto ha sido eliminado.', 'success');
            } catch (error) {
                obtenerHelados(); 
                console.error('Error al eliminar el helado:', error);
                
                const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Hubo un problema al eliminar el helado. (Error 400 en servidor)';
                
                Swal.fire('Error', errorMessage, 'error');
            }
        }
    }, [obtenerHelados]);


    const handleEdit = useCallback((heladoId) => {
        navigate(`/editar-helado/${heladoId}`);
    }, [navigate]);

    const handleInfo = useCallback((heladoId) => {
        const helado = helados.find(h => h._id === heladoId);
        setSelectedHelado(helado);
        setOpenInfoModal(true);
    }, [helados]);

    // Renderizador de Celdas de Acción
    const getActionCellRenderer = useCallback(() => (params) => {
        const id = params.data._id || params.data.id; 
        
        return (
            <ActionButtons
                onInfo={() => handleInfo(id)} 
                onEdit={() => handleEdit(id)}
                onDelete={() => handleDelete(id)}
                usuarioRol={usuarioRol}
            />
        );
    }, [handleInfo, handleEdit, handleDelete, usuarioRol]);


    // Definición de Columnas para Escritorio (precios en guaraníes)
    const desktopColumns = useMemo(() => [
        {
            headerName: "Nombre",
            field: "nombre",
            flex: 2, 
            minWidth: 200,
        },
        {
            headerName: "Imagen",
            field: "imagen",
            width: 100,
            cellRenderer: (params) => (
                <img
                    src={params.value}
                    alt={`${params.data.nombre} imagen`}
                    style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '4px',
                        objectFit: 'cover'
                    }}
                />
            ),
        },
        {
            headerName: "Costo",
            field: "costo",
            width: 100,
            valueFormatter: (params) => enGuaranies(params.value),
        },
        {
            headerName: "Precio Base",
            field: "precioBase",
            width: 150,
            valueFormatter: (params) => enGuaranies(params.value),
        },
        {
            headerName: "Precio Venta",
            field: "precioVenta",
            width: 150,
            valueFormatter: (params) => enGuaranies(params.value),
        },
        {
            headerName: "Tipo",
            field: "tipo",
            width: 100,
        },
        {
            headerName: "Acciones",
            field: "acciones",
            width: 200,
            cellRenderer: getActionCellRenderer(),
            suppressMovable: true,
            suppressResize: true,
            lockVisible: true, 
        }
    ], [getActionCellRenderer]); 

    const porPagina = 20;
    const paginas = Math.max(1, Math.ceil(heladosFiltrados.length / porPagina));
    const actual = Math.min(paginaActual, paginas);
    const tarjetas = (
        <>
            {heladosFiltrados.slice((actual - 1) * porPagina, actual * porPagina).map(h => (
                <Paper key={h._id} sx={{ p: 1, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    {miniatura(h.imagen)}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography fontWeight={700} lineHeight={1.25} sx={{ overflowWrap: 'anywhere' }}>{h.nombre}</Typography>
                        <Typography color="text.secondary">
                            {[h.tipo, h.precioVenta != null && enGuaranies(h.precioVenta)].filter(Boolean).join(' · ')}
                        </Typography>
                        <Box display="flex" justifyContent="flex-end">
                            <ActionButtons usuarioRol={usuarioRol} onInfo={() => handleInfo(h._id)}
                                onEdit={() => handleEdit(h._id)} onDelete={() => handleDelete(h._id)} />
                        </Box>
                    </Box>
                </Paper>
            ))}
            {paginas > 1 && <Box display="flex" justifyContent="center" mt={2}>
                <Pagination count={paginas} page={actual} siblingCount={0} color="primary"
                    onChange={(_, n) => setPaginaActual(n)} />
            </Box>}
        </>
    );

    return pagina({
        titulo: 'Lista de productos',
        acciones: (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/agregar-helado')}>
                Agregar producto
            </Button>
        ),
    },
        <>
            <TextField
                fullWidth
                size="small"
                value={terminoBusqueda}
                onChange={(e) => { setTerminoBusqueda(e.target.value); setPaginaActual(1); }}
                placeholder="Buscar productos por nombre"
                inputProps={{ 'aria-label': 'Buscar productos por nombre' }}
                InputProps={{ startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} /> }}
                sx={{ mb: 1.5 }}
            />

            {loading ? cargando('Cargando productos…')
                : fallo ? falla('No se pudieron cargar los productos.', obtenerHelados)
                    : heladosFiltrados.length === 0
                        ? vacio(terminoBusqueda ? 'Ningún producto coincide con la búsqueda.' : 'Todavía no hay productos.')
                        : isMobile ? tarjetas : (
                            <Paper sx={{ height: 590, width: '100%', overflow: 'hidden' }} className="ag-theme-alpine">
                                <AgGridReact
                                    ref={gridRef}
                                    rowData={heladosFiltrados.map((helado) => ({ ...helado, id: helado._id }))}
                                    columnDefs={desktopColumns}
                                    pagination={true}
                                    paginationPageSize={10}
                                    paginationPageSizeSelector={[10, 30, 50, 100]}
                                    defaultColDef={{ sortable: true, filter: true, resizable: true }}
                                    headerHeight={48}
                                    rowHeight={72}
                                />
                            </Paper>
                        )}

            <Suspense fallback={<CircularProgress />}>
                {openInfoModal && selectedHelado && (
                    <HeladoDetalles
                        open={openInfoModal}
                        onClose={() => setOpenInfoModal(false)}
                        helado={selectedHelado}
                    />
                )}
            </Suspense>
        </>);
};

export default ListaHelados;