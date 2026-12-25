import { useCallback, useEffect, useState } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { cargando, falla, opciones, pagina, totales as importes, vacio } from '../ui/vistas';
import api from '../../utils/api';
import { enGuaranies, formatearPrecio } from '../../utils/precios';

const AZUL = '#1d4ed8';

// Indicadores del gráfico: nombre, color y cómo se calcula.
const INDICADORES = {
    ventas: ['Venta total', '#1976d2', 'Cantidad vendida × precio de venta'],
    ingresoBruto: ['Ganancia base', '#9c27b0', 'Cantidad vendida × precio base'],
    gananciaNegocio: ['Ganancia real', '#2e7d32', 'Ganancia base menos costo de mercadería'],
};

// Las fechas llegan como día calendario (AAAA-MM-DD): se formatean en UTC para que no se corran.
const fechaCorta = dia => new Date(dia + 'T12:00:00Z')
    .toLocaleDateString('es-PY', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const cuenta = (n, uno, varios) => `${formatearPrecio(n)} ${n === 1 ? uno : varios}`;

const seccion = (titulo, contenido, nota) => (
    <Paper component="section" aria-label={titulo} sx={{ p: 1.5, mb: 1.5 }}>
        <Typography variant="h6" component="h2">{titulo}</Typography>
        {nota && <Typography variant="body2" color="text.secondary">{nota}</Typography>}
        {contenido}
    </Paper>
);

const indicador = (rotulo, valor, color, ayuda, destacado) => (
    <Paper key={rotulo} data-indicador={rotulo} sx={{ p: 1.5, borderLeft: `6px solid ${color}`, minWidth: 0 }}>
        <Typography color="text.secondary">{rotulo}</Typography>
        <Typography fontWeight={700} fontSize={destacado ? '2rem' : '1.625rem'} lineHeight={1.25}
            sx={{ overflowWrap: 'anywhere' }}>
            {valor}
        </Typography>
        {ayuda && <Typography variant="body2" color="text.secondary">{ayuda}</Typography>}
    </Paper>
);

// Barra horizontal con el valor escrito: se entiende sin depender del color ni del largo.
const barra = ({ clave, rotulo, valor, maximo, texto, detalle, color = AZUL, marca }) => (
    <Box component="li" key={clave} sx={{ py: 0.75 }}>
        <Box display="flex" flexWrap="wrap" justifyContent="space-between" alignItems="baseline" columnGap={1}>
            <Typography sx={{ overflowWrap: 'anywhere', minWidth: 0 }}>
                {rotulo}{marca && <Box component="strong" sx={{ ml: 1, color }}>{marca}</Box>}
            </Typography>
            <Typography fontWeight={700} fontSize="1.25rem" sx={{ ml: 'auto' }}>{texto}</Typography>
        </Box>
        <Box aria-hidden sx={{ height: 14, bgcolor: '#e5e7eb', borderRadius: '4px', my: 0.5 }}>
            <Box sx={{ height: '100%', borderRadius: '4px', bgcolor: color, width: maximo ? `${valor / maximo * 100}%` : 0 }} />
        </Box>
        {detalle && <Typography variant="body2" color="text.secondary">{detalle}</Typography>}
    </Box>
);

const barras = filas => <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>{filas.map(barra)}</Box>;

// Compara dos grupos (tipo o turno) por ventas al público.
function comparacion(grupos, claves) {
    const maximo = Math.max(...claves.map(([clave]) => grupos[clave].ventas));
    return barras(claves.map(([clave, rotulo, color]) => {
        const grupo = grupos[clave];
        return {
            clave, rotulo, color, maximo, valor: grupo.ventas, texto: enGuaranies(grupo.ventas),
            detalle: `${cuenta(grupo.unidades, 'unidad', 'unidades')} · ganancia ${enGuaranies(grupo.gananciaNegocio)}`,
        };
    }));
}

// Gráfico de los 7 días para el indicador elegido, con su acumulado, promedio y mejor día.
function evolucion({ dias, indicadores }, elegido, elegir) {
    const [nombre, color, formula] = INDICADORES[elegido];
    const { total, promedioDiario, mejorDia } = indicadores[elegido];
    const maximo = Math.max(...dias.map(d => d[elegido]));
    return seccion('Últimos 7 días', <>
        <Box mt={1}>
            {opciones({
                titulo: 'Indicador', valor: elegido, cambiar: elegir, minimo: 6.5,
                lista: Object.entries(INDICADORES).map(([clave, [texto]]) => [clave, texto]),
            })}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1 }}>{formula}.</Typography>
        <Box data-acumulado={elegido} sx={{ borderLeft: `6px solid ${color}`, pl: 1.5, mb: 1 }}>
            {importes([
                ['Acumulado', enGuaranies(total)],
                ['Promedio diario', enGuaranies(promedioDiario)],
                ['Mejor día', mejorDia ? `${fechaCorta(mejorDia.fecha)} · ${enGuaranies(mejorDia.importe)}` : 'Sin ventas'],
            ])}
        </Box>
        <Box aria-label={nombre + ' por día'}>
            {barras(dias.map(d => ({
                clave: d.fecha, rotulo: fechaCorta(d.fecha), valor: d[elegido], maximo, color,
                marca: d.fecha === mejorDia?.fecha ? 'Mejor día' : null,
                texto: enGuaranies(d[elegido]),
                detalle: d.notas ? cuenta(d.notas, 'nota', 'notas') : 'Sin ventas',
            })))}
        </Box>
    </>);
}

function contenido(datos, elegido, elegir) {
    const { totales, productos } = datos;
    const porDia = evolucion(datos, elegido, elegir);

    if (!totales.notas) {
        return <>
            <Box mb={1.5}>{vacio('No hay notas finalizadas en los últimos 7 días.')}</Box>
            {porDia}
        </>;
    }

    return <>
        {datos.renglonesSinPrecios > 0 && <Paper role="alert" sx={{ p: 1.5, mb: 1.5, borderColor: 'warning.main' }}>
            <Typography>
                Hay {cuenta(datos.renglonesSinPrecios, 'producto vendido', 'productos vendidos')} sin precios guardados:
                sus unidades cuentan, pero no suman importes.
            </Typography>
        </Paper>}

        <Box display="grid" gap={1} mb={1.5} gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 15rem), 1fr))">
            {indicador('Ganancia del negocio', enGuaranies(totales.gananciaNegocio), '#2e7d32',
                'Ganancia de la mercadería, antes de otros gastos', true)}
            {indicador('Ventas al público', enGuaranies(totales.ventas), AZUL, 'Cantidad × precio de venta', true)}
            {indicador('Ingreso bruto del negocio', enGuaranies(totales.ingresoBruto), '#0e7490', 'Cantidad × precio base')}
            {indicador('Costo de mercadería', enGuaranies(totales.costo), '#c2410c', 'Cantidad × costo')}
            {indicador('Ganancia de vendedores', enGuaranies(totales.gananciaVendedores), '#9c27b0', 'Ventas menos ingreso bruto')}
        </Box>

        <Box display="grid" gap={1} mb={1.5} gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 9rem), 1fr))">
            {indicador('Productos vendidos', formatearPrecio(totales.unidades), '#6b7280')}
            {indicador('Notas finalizadas', formatearPrecio(totales.notas), '#6b7280')}
        </Box>

        {porDia}

        {seccion('5 productos más vendidos', productos.length
            ? barras(productos.map((p, i) => ({
                clave: p.id, rotulo: `${i + 1}. ${p.nombre || 'Producto sin nombre'}`, valor: p.unidades,
                maximo: productos[0].unidades, texto: cuenta(p.unidades, 'unidad', 'unidades'),
                detalle: `Ventas ${enGuaranies(p.ventas)}`,
            })))
            : <Typography color="text.secondary">No se vendieron productos.</Typography>)}

        <Box display="grid" columnGap={1.5} gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 18rem), 1fr))">
            {seccion('Por tipo', comparacion(datos.porTipo,
                [['helados', 'Helados', '#1976d2'], ['golosinas', 'Golosinas', '#2e7d32']]), 'Ventas al público')}
            {seccion('Por turno', comparacion(datos.porTurno,
                [['dia', 'Día', '#fbc02d'], ['noche', 'Noche', '#374151']]), 'Ventas al público')}
        </Box>
    </>;
}

const ResumenVentas = () => {
    const [datos, setDatos] = useState(null);
    const [error, setError] = useState(false);
    const [elegido, setElegido] = useState('gananciaNegocio');

    const cargar = useCallback(async () => {
        setError(false);
        setDatos(null);
        try {
            setDatos((await api.get('/ventas/resumen')).data);
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => { cargar(); }, [cargar]);

    return pagina({ titulo: 'Resumen de ventas', ancho: 900 },
        error ? falla('No se pudo cargar el resumen de ventas.', cargar)
            : !datos ? cargando('Calculando ventas…')
                : <>
                    <Typography color="text.secondary" sx={{ mb: 1.5 }}>
                        Últimos 7 días: del {fechaCorta(datos.desde)} al {fechaCorta(datos.hasta)}.
                        Solo notas finalizadas, según la fecha en que se finalizaron.
                    </Typography>
                    {datos.notasSinFecha > 0 && <Paper role="note" sx={{ p: 1.5, mb: 1.5 }}>
                        <Typography variant="body2">
                            No se incluyen {cuenta(datos.notasSinFecha, 'nota finalizada', 'notas finalizadas')} sin fecha
                            de finalización registrada.
                        </Typography>
                    </Paper>}
                    {contenido(datos, elegido, setElegido)}
                </>);
};

export default ResumenVentas;
