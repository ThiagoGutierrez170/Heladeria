import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Box, Button, Pagination, Paper, Typography } from '@mui/material';
import { cargando, datos, distintivoTurno, falla, filtrosHistorial, pagina, totales, vacio } from '../ui/vistas';

const RegistroFinalizados = () => {
    const [notas, setNotas] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [fallo, setFallo] = useState(false);
    
    // 1. ESTADOS PARA FILTROS (Inputs y Aplicados)
    const [filterInputs, setFilterInputs] = useState({
        playa: '',
        startDate: '',
        endDate: ''
    });

    const [appliedFilters, setAppliedFilters] = useState({
        playa: '',
        startDate: '',
        endDate: ''
    });

    const navigate = useNavigate();

    // 2. FUNCIÓN DE CARGA CONECTADA AL BACKEND
    const fetchNotasFinalizadas = useCallback(async (currentPage, filters) => {
        setLoading(true);
        setFallo(false);
        try {
            // Construimos la query string con los filtros reales
            const params = new URLSearchParams({
                page: currentPage,
                limit: 20,
                playa: filters.playa || '',
                startDate: filters.startDate || '',
                endDate: filters.endDate || ''
            }).toString();

            const response = await api.get(`/nota/finalizadas?${params}`);
            
            setNotas(response.data.notas);
            setTotalPages(response.data.totalPages);
        } catch (error) {
            console.error('Error al cargar las notas finalizadas:', error);
            setFallo(true);
        } finally {
            setLoading(false);
        }
    }, []);

    // 3. EFECTO: Se dispara al cambiar página o aplicar filtros
    useEffect(() => {
        fetchNotasFinalizadas(page, appliedFilters);
    }, [page, appliedFilters, fetchNotasFinalizadas]);

    // 4. MANEJADORES DE FILTROS
    const handleInputChange = (e) => {
        setFilterInputs({
            ...filterInputs,
            [e.target.name]: e.target.value
        });
    };

    const handleApplyFilters = () => {
        setPage(1); // Resetear a la primera página al filtrar
        setAppliedFilters(filterInputs);
    };

    const handleClearFilters = () => {
        const reset = { playa: '', startDate: '', endDate: '' };
        setFilterInputs(reset);
        setAppliedFilters(reset);
        setPage(1);
    };

    const handlePageChange = (event, value) => {
        setPage(value);
        window.scrollTo(0, 0);
    };

    const formatearGs = (valor) => {
        return new Intl.NumberFormat('es-PY').format(valor || 0);
    };

    const tarjetas = notas.map(nota => (
        <Paper key={nota._id} sx={{ p: 1.5, mb: 1 }}>
            <Typography variant="h6" component="p" sx={{ overflowWrap: 'anywhere', mb: 0.5 }}>
                {nota.vendedor_id?.nombre} {nota.vendedor_id?.apellido}
            </Typography>
            {datos([
                ['Playa', <>{nota.playa}<Box>{distintivoTurno(nota.turno)}</Box></>],
                ['Fecha', new Date(nota.createdAt).toLocaleDateString()],
            ], 90)}
            {totales([['Ganancia Base', formatearGs(nota.totalBase || nota.gananciaBaseTotal) + ' Gs']])}
            <Box display="flex" gap={1} mt={1}>
                <Button fullWidth variant="contained" onClick={() => navigate(`/nota-detalle/${nota._id}`)}>Detalle</Button>
                <Button fullWidth variant="outlined" onClick={() => navigate(`/factura/${nota._id}`)}>Factura</Button>
            </Box>
        </Paper>
    ));

    return pagina({ titulo: 'Registro de Notas Finalizadas', ancho: 900 },
        <>
            {filtrosHistorial({
                valores: filterInputs, cambiar: handleInputChange, filtrar: handleApplyFilters, limpiar: handleClearFilters,
            })}
            {loading ? cargando('Cargando notas…')
                : fallo ? falla('No se pudieron cargar las notas.', () => fetchNotasFinalizadas(page, appliedFilters))
                    : <>
                        {notas.length === 0 ? vacio('No se encontraron notas con los criterios seleccionados.') : tarjetas}
                        <Box display="flex" justifyContent="center" mt={2}>
                            <Pagination count={totalPages} page={page} onChange={handlePageChange} color="primary"
                                siblingCount={0} />
                        </Box>
                    </>}
        </>);
};

export default RegistroFinalizados;