import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../utils/api';
import { Box, Button, Pagination, Paper, Typography } from '@mui/material';
import { cargando, datos, distintivoTurno, falla, totales, filtrosHistorial, pagina, vacio } from '../../ui/vistas';

const Registrofinalizados = () => {
    const [notas, setNotas] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [fallo, setFallo] = useState(false);
    
    // Estado para los inputs del filtro
    const [filterInputs, setFilterInputs] = useState({
        playa: '',
        startDate: '',
        endDate: ''
    });

    // Estado persistente que se envía a la API
    const [appliedFilters, setAppliedFilters] = useState({
        playa: '',
        startDate: '',
        endDate: ''
    });

    const navigate = useNavigate();

    // Función de carga
    const fetchNotasSupervisor = useCallback(async (currentPage, filters) => {
        setLoading(true);
        setFallo(false);
        try {
            const params = new URLSearchParams({
                page: currentPage,
                limit: 20,
                playa: filters.playa || '', 
                startDate: filters.startDate || '',
                endDate: filters.endDate || ''
            }).toString();

            const response = await api.get(`/nota/finalizadas/supervisor?${params}`);
            setNotas(response.data.notas);
            setTotalPages(response.data.totalPages);
        } catch (error) {
            console.error('Error al cargar las notas:', error);
            setFallo(true);
        } finally {
            setLoading(false);
        }
    }, []);

    // Se dispara cuando cambia la página o se aplican filtros
    useEffect(() => {
        fetchNotasSupervisor(page, appliedFilters);
    }, [page, appliedFilters, fetchNotasSupervisor]);

    const handleInputChange = (e) => {
        setFilterInputs({
            ...filterInputs,
            [e.target.name]: e.target.value
        });
    };

    const handleApplyFilters = () => {
        setPage(1); // Resetear a página 1
        setAppliedFilters(filterInputs); // Esto dispara el useEffect
    };

    const handleClearFilters = () => {
        const cleared = { playa: '', startDate: '', endDate: '' };
        setFilterInputs(cleared);
        setAppliedFilters(cleared);
        setPage(1);
    };

    const handlePageChange = (event, value) => {
        setPage(value);
        window.scrollTo(0, 0);
    };

    const formatearGs = (valor) => new Intl.NumberFormat('es-PY').format(valor || 0);

    const tarjetas = notas.map(nota => (
        <Paper key={nota._id} sx={{ p: 1.5, mb: 1 }}>
            <Typography variant="h6" component="p" sx={{ overflowWrap: 'anywhere', mb: 0.5 }}>
                {nota.vendedor_id?.nombre} {nota.vendedor_id?.apellido}
            </Typography>
            {datos([['Playa', <>{nota.playa}<Box>{distintivoTurno(nota.turno)}</Box></>]])}
            {totales([['Total Recaudado', formatearGs(nota.recaudacionTotal) + ' Gs']])}
            <Button fullWidth variant="contained" sx={{ mt: 1 }} onClick={() => navigate(`/S-detalle-nota/${nota._id}`)}>
                Ver Detalle
            </Button>
        </Paper>
    ));

    return pagina({ titulo: 'Control de Ventas (Supervisores)', ancho: 900 },
        <>
            {filtrosHistorial({
                valores: filterInputs, cambiar: handleInputChange, filtrar: handleApplyFilters, limpiar: handleClearFilters,
                rotulo: 'Filtrar por Playa', todas: 'Todas las playas',
            })}
            {loading ? cargando('Cargando registros…')
                : fallo ? falla('No se pudieron cargar los registros.', () => fetchNotasSupervisor(page, appliedFilters))
                    : <>
                        {notas.length === 0 ? vacio('No se encontraron registros.') : tarjetas}
                        <Box display="flex" justifyContent="center" mt={2}>
                            <Pagination count={totalPages} page={page} onChange={handlePageChange} color="primary"
                                siblingCount={0} />
                        </Box>
                    </>}
        </>);
};

export default Registrofinalizados;