/* eslint-disable react/display-name */
import React, { lazy, Suspense, useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Box, Button, Chip, IconButton, Paper, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { cargando, falla, pagina, vacio } from '../ui/vistas';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import api from '../../utils/api';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import InfoIcon from '@mui/icons-material/Info';
import AddIcon from '@mui/icons-material/Add';

const InfoModal = lazy(() => import('../Vendedores/VendedorDetalles'));

const ActionButtons = React.memo(({ onEdit, onDelete, onInfo }) => (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', flexShrink: 0 }}>
        <IconButton onClick={onInfo} color="info" aria-label="Información"><InfoIcon /></IconButton>
        <IconButton onClick={onEdit} color="primary" aria-label="Editar"><EditIcon /></IconButton>
        <IconButton aria-label="Eliminar" onClick={onDelete} color="error"><DeleteIcon /></IconButton>
    </Box>
));

const VendedoresList = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const [vendedores, setVendedores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const navigate = useNavigate();
    const [selectedVendedor, setSelectedVendedor] = useState(null);
    const [openInfoModal, setOpenInfoModal] = useState(false);
    const gridRef = useRef(null);
    const [busqueda, setBusqueda] = useState('');


    const fetchVendedores = async () => {
        setLoading(true);
        setError(false);
        try {
            const response = await api.get(`/vendedor/`);
            
            // Aseguramos el orden: Activos (true) primero, Inactivos (false) al final
            const listaOrdenada = response.data.sort((a, b) => {
                if (a.estado === b.estado) return 0;
                return a.estado ? -1 : 1;
            });
            
            setVendedores(listaOrdenada);
        } catch (error) {
            console.error('Error al obtener los vendedores:', error);
            Swal.fire('Error', 'Error al obtener los vendedores', 'error');
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVendedores();
    }, []);

    const handleDelete = useCallback(async (vendedorId) => {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: "¡No podrás recuperar este vendedor!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar!',
            cancelButtonText: 'Cancelar',
        });
        if (result.isConfirmed) {
            try {
                await api.delete(`/vendedor/${vendedorId}`);
                setVendedores(prev => prev.filter(vendedor => vendedor._id !== vendedorId));
                Swal.fire('Eliminado!', 'El vendedor ha sido eliminado.', 'success');
            } catch (error) {
                Swal.fire('Error', 'Hubo un problema al eliminar el vendedor.', 'error');
            }
        }
    }, []);

    const handleEdit = useCallback((vendedorId) => {
        navigate(`/editar-vendedor/${vendedorId}`);
    }, [navigate]);

    const handleInfo = useCallback((vendedorId) => {
        const vendedor = vendedores.find(v => v._id === vendedorId);
        setSelectedVendedor(vendedor);
        setOpenInfoModal(true);
    }, [vendedores]);

    // --- COLUMNAS ESCRITORIO (Solo Nombre) ---
    const desktopColumns = useMemo(() => [
        { headerName: "Nombre", field: "nombre", flex: 1 },
        // Eliminé la columna "Apellido"
        { headerName: "C.I.", field: "ci", width: 120 },
        { 
            headerName: "Estado", 
            field: "estado", 
            width: 120,
            cellStyle: { display: 'flex', alignItems: 'center' },
            cellRenderer: (params) => (
                <Chip label={params.value ? 'Activo' : 'Inactivo'} color={params.value ? 'success' : 'default'}
                    size="small" variant="outlined" />
            )
        },
        {
            headerName: "Acciones",
            field: "acciones",
            width: 170,
            cellRenderer: (params) => (
                <ActionButtons
                    onInfo={() => handleInfo(params.data._id)}
                    onEdit={() => handleEdit(params.data._id)}
                    onDelete={() => handleDelete(params.data._id)}
                />
            ),
        },
    ], [handleInfo, handleEdit, handleDelete]);

    const estadoChip = activo => (
        <Chip label={activo ? 'Activo' : 'Inactivo'} color={activo ? 'success' : 'default'} size="small" variant="outlined" />
    );
    // Celular: una tarjeta por vendedor. Desde 600px se conserva la grilla con orden y filtros por columna.
    const visibles = vendedores.filter(v => (v.nombre + ' ' + (v.apellido ?? '')).toLowerCase().includes(busqueda.toLowerCase()));
    const tarjetas = (
        <>
            <TextField fullWidth size="small" placeholder="Buscar vendedor por nombre" value={busqueda}
                onChange={e => setBusqueda(e.target.value)} inputProps={{ 'aria-label': 'Buscar vendedor por nombre' }} sx={{ mb: 1 }} />
            {visibles.length === 0 && vacio('Ningún vendedor coincide con la búsqueda.')}
            {visibles.map(v => (
                <Paper key={v._id} sx={{ p: 1.5, mb: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ flex: '999 1 11rem', minWidth: 0 }}>
                        <Typography variant="h6" component="p" sx={{ overflowWrap: 'anywhere' }}>{v.nombre} {v.apellido}</Typography>
                        {estadoChip(v.estado)}
                    </Box>
                    <Box sx={{ ml: 'auto' }}>
                        <ActionButtons onInfo={() => handleInfo(v._id)} onEdit={() => handleEdit(v._id)}
                            onDelete={() => handleDelete(v._id)} />
                    </Box>
                </Paper>
            ))}
        </>
    );

    return pagina({
        titulo: 'Vendedores',
        acciones: <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/agregar-vendedor')}>Nuevo</Button>,
    },
        <>
            {loading ? cargando('Cargando vendedores…')
                : error ? falla('Error al cargar datos.', fetchVendedores)
                    : vendedores.length === 0 ? vacio('Todavía no hay vendedores.')
                        : isMobile ? tarjetas : (
                            <div className="ag-theme-alpine" style={{ width: '100%' }}>
                                <AgGridReact
                                    ref={gridRef}
                                    rowData={vendedores}
                                    columnDefs={desktopColumns}
                                    pagination={false}
                                    domLayout="autoHeight"
                                    defaultColDef={{ sortable: true, filter: true, resizable: true }}
                                    rowHeight={50}
                                    headerHeight={50}
                                    animateRows={true}
                                />
                            </div>
                        )}

            <Suspense fallback={null}>
                {openInfoModal && selectedVendedor && (
                    <InfoModal 
                        open={openInfoModal} 
                        onClose={() => setOpenInfoModal(false)} 
                        vendedor={selectedVendedor} 
                    />
                )}
            </Suspense>
        </>);
};

export default VendedoresList;