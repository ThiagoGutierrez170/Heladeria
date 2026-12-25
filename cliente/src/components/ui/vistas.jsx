// Piezas visuales compartidas. Son funciones de vista (se llaman, no se montan como <Componente />):
// no tienen estado y así no agregan comprobación de propiedades entre componentes.
import {
    Box, Button, Chip, CircularProgress, IconButton, InputBase, MenuItem, Paper, TextField, ToggleButton, ToggleButtonGroup,
    Typography,
} from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Add from '@mui/icons-material/Add';
import Remove from '@mui/icons-material/Remove';
import WbSunny from '@mui/icons-material/WbSunny';
import DarkMode from '@mui/icons-material/DarkMode';

// Tamaño de texto dentro de un área que se descarga como PNG: en pantalla crece con la ampliación
// de texto; en la imagen, de ancho fijo, se usa el mismo tamaño en píxeles para que no se recorte.
export const letra = px => ({ fontSize: px / 16 + 'rem', '[data-imagen] &': { fontSize: px + 'px' } });

// Tabla de comprobante: si no entra (pantalla angosta o texto ampliado), cada fila pasa a varios renglones,
// con el nombre arriba. El límite en rem acompaña el tamaño de letra. La imagen PNG conserva la tabla.
export const tablaAdaptable = {
    containerType: 'inline-size',
    // La imagen PNG no lleva fotos: sin la columna, las filas no heredan su alto.
    '& [data-imagen] [data-column="imagen"], [data-imagen] & [data-column="imagen"]': { display: 'none' },
    '@container (max-width: 17rem)': {
        '& table:not([data-imagen] *), & thead:not([data-imagen] *), & tbody:not([data-imagen] *)': { display: 'block' },
        '& tr:not([data-imagen] *)': { display: 'flex', flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #ddd' },
        '& th:not([data-imagen] *), & td:not([data-imagen] *)': { display: 'block', borderBottom: 0, width: 'auto' },
        '& tr > :nth-of-type(2):not([data-imagen] *)': { flex: '1 1 60%', minWidth: 0 },
        '& tr > :last-of-type:not([data-imagen] *)': { marginLeft: 'auto' },
    },
};

// Encabezado y contenedor de una pantalla. `volver` es la acción de la flecha.
export function pagina({ ancho = 1180, ...cabecera }, contenido) {
    return (
        <Box sx={{ maxWidth: ancho, mx: 'auto', px: 1.5, pt: 1.5, pb: 3 }}>
            {encabezado(cabecera)}
            {contenido}
        </Box>
    );
}

export function encabezado({ titulo, volver, textoVolver = 'Volver', acciones }) {
    return (
        <Box display="flex" alignItems="center" flexWrap="wrap" gap={1} mb={1.5} minHeight={44}>
            {volver && <IconButton onClick={volver} aria-label={textoVolver} edge="start"><ArrowBack /></IconButton>}
            <Typography variant="h5" component="h1" sx={{ flex: '1 1 10rem', minWidth: 0, overflowWrap: 'anywhere' }}>{titulo}</Typography>
            {acciones}
        </Box>
    );
}

export const cargando = (texto = 'Cargando…') => (
    <Box role="status" display="flex" flexDirection="column" alignItems="center" gap={1} py={6}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary">{texto}</Typography>
    </Box>
);

export const vacio = texto => (
    <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="text.secondary">{texto}</Typography>
    </Paper>
);

export const falla = (texto, reintentar) => (
    <Paper role="alert" sx={{ p: 3, textAlign: 'center', borderColor: 'error.main' }}>
        <Typography color="error" sx={{ mb: reintentar ? 2 : 0 }}>{texto}</Typography>
        {reintentar && <Button variant="outlined" onClick={reintentar}>Reintentar</Button>}
    </Paper>
);

// Pares rótulo/valor en columnas que se acomodan al ancho.
export function datos(pares, minimo = 110) {
    return (
        <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1, gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minimo / 16}rem), 1fr))` }}>
            {pares.filter(Boolean).map(([rotulo, valor]) => (
                <Box key={rotulo} minWidth={0}>
                    <Typography component="dt" variant="caption" color="text.secondary">{rotulo}</Typography>
                    <Typography component="dd" fontWeight={600} sx={{ m: 0, overflowWrap: 'anywhere' }}>{valor}</Typography>
                </Box>
            ))}
        </Box>
    );
}

// Importes destacados: rótulo a la izquierda y valor grande a la derecha.
export function totales(pares) {
    return (
        <Box component="dl" sx={{ m: 0 }}>
            {pares.map(([rotulo, valor]) => (
                <Box key={rotulo} display="flex" flexWrap="wrap" alignItems="baseline" justifyContent="space-between" columnGap={1} py={0.25}>
                    <Typography component="dt" color="text.secondary">{rotulo}</Typography>
                    <Typography component="dd" fontWeight={700} fontSize="1.5rem" sx={{ m: 0, ml: 'auto', overflowWrap: 'anywhere' }}>
                        {valor}
                    </Typography>
                </Box>
            ))}
        </Box>
    );
}

export const miniatura = imagen => (
    <Box component="img" src={imagen} alt="" sx={{
        width: 72, height: 72, flexShrink: 0, objectFit: 'cover', borderRadius: 1, bgcolor: '#f3f4f6',
        '@media (max-width:359px)': { width: 56, height: 56 },
    }} />
);

// Contexto de la nota sobre la que se trabaja.
export const resumenNota = nota => (
    <Paper sx={{ p: 1.5, mb: 1 }}>
        <Typography variant="h6" component="p" sx={{ overflowWrap: 'anywhere' }}>
            {nota.vendedor_id ? `${nota.vendedor_id.nombre} ${nota.vendedor_id.apellido ?? ''}` : 'Sin vendedor asignado'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
            {[nota.playa, nota.tipo === 'golosinas' ? 'Golosinas' : 'Helados', 'Turno ' + (nota.turno === 'noche' ? 'Noche' : 'Día')]
                .join(' · ')}
        </Typography>
    </Paper>
);

// Cantidad entera con botones − y +. `cambiar` recibe texto, igual que al escribir en el campo.
export function campoCantidad({ etiqueta, nombre, valor, cambiar, error, maximo, campo }) {
    const actual = Number(valor || 0);
    const boton = { width: 48, height: 48, borderRadius: 0, color: 'primary.main' };
    return (
        <Box sx={{ flexShrink: 0, textAlign: 'center' }}>
            <Typography variant="caption" color={error ? 'error' : 'text.secondary'} display="block">{etiqueta}</Typography>
            <Box display="flex" alignItems="center" sx={{
                border: '1px solid', borderColor: error ? 'error.main' : '#6b7280', borderRadius: 1, overflow: 'hidden',
                bgcolor: '#fff', '&:focus-within': { borderColor: 'primary.main', boxShadow: '0 0 0 2px rgba(29,78,216,.35)' },
            }}>
                <IconButton sx={boton} aria-label={'Quitar una unidad: ' + nombre} disabled={actual <= 0}
                    onClick={() => cambiar(String(Math.max(0, Math.floor(actual) - 1)))}>
                    <Remove />
                </IconButton>
                <InputBase type="number" name={campo} value={valor} placeholder="0" onChange={e => cambiar(e.target.value)}
                    inputProps={{
                        min: 0, max: maximo, step: 1, inputMode: 'numeric', 'aria-label': nombre,
                        'aria-invalid': error || undefined,
                        style: { textAlign: 'center', fontSize: '1.375rem', fontWeight: 700, padding: 0, height: 48 },
                    }}
                    sx={{ width: '3rem', borderLeft: '1px solid #d1d5db', borderRight: '1px solid #d1d5db' }} />
                <IconButton sx={boton} aria-label={'Agregar una unidad: ' + nombre}
                    onClick={() => cambiar(String(Math.floor(actual) + 1))}>
                    <Add />
                </IconButton>
            </Box>
        </Box>
    );
}

// Renglón de producto: imagen a la izquierda; a su lado el nombre y, debajo, los datos y el control.
export function tarjetaProducto({ clave, imagen, nombre, detalle, resaltado, error, control }) {
    return (
        <Paper component="li" key={clave} sx={{
            display: 'flex', alignItems: 'center', gap: 1, p: 1, minWidth: 0, borderWidth: resaltado || error ? 2 : 1,
            borderStyle: 'solid', borderColor: error ? 'error.main' : resaltado ? 'primary.main' : 'divider',
        }}>
            {imagen !== undefined && miniatura(imagen)}
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={700} lineHeight={1.25} sx={{ overflowWrap: 'anywhere' }}>
                    {nombre}
                </Typography>
                <Box display="flex" flexWrap="wrap" alignItems="flex-end" columnGap={1} rowGap={0.5} mt={0.25}>
                    {detalle && <Box sx={{ flex: '1 1 6.5rem', minWidth: 0, alignSelf: 'center' }}>{detalle}</Box>}
                    <Box sx={{ ml: 'auto' }}>{control}</Box>
                </Box>
            </Box>
        </Paper>
    );
}

export const secundario = (texto, error) => (
    <Typography variant="body2" color={error ? 'error' : 'text.secondary'} fontWeight={error ? 700 : 500}>{texto}</Typography>
);

export function listaTarjetas(titulo, tarjetas, columnas = 2) {
    return (
        <Box component="section" sx={{ mb: 2 }}>
            {titulo && <Typography variant="subtitle2" component="h2" color="text.secondary" sx={{ mb: 1 }}>{titulo}</Typography>}
            <Box component="ul" sx={{
                m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1,
                gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: `repeat(${columnas}, minmax(0,1fr))` },
            }}>
                {tarjetas}
            </Box>
        </Box>
    );
}

const turnos = {
    dia: ['Día', WbSunny, '#fef3c7', '#111827'],
    noche: ['Noche', DarkMode, '#374151', '#ffffff'],
};

// Distintivo del turno registrado en la nota. Sin ese dato no muestra nada.
export function distintivoTurno(turno) {
    if (!turnos[turno]) return null;
    const [texto, Icono, fondo, color] = turnos[turno];
    return <Chip data-turno={turno} icon={<Icono />} label={texto}
        sx={{ bgcolor: fondo, color, '& .MuiChip-icon': { color: 'inherit' } }} />;
}

// Colores de las acciones de una nota (los de V1). El naranja es más oscuro para leerse con texto blanco.
export const colorAccion = {
    editar: { color: 'primary' },
    recargar: { color: 'secondary' },
    imagen: { sx: { bgcolor: '#c2410c', color: '#ffffff', '&:hover': { bgcolor: '#9a3412' } } },
    eliminar: { color: 'error' },
    finalizar: { color: 'success' },
};

// Fondo, fondo al pasar el cursor y texto de las opciones que se identifican por color.
const colorOpcion = {
    helados: ['#1976d2', '#1565c0', '#ffffff'],
    golosinas: ['#2e7d32', '#1b5e20', '#ffffff'],
    dia: ['#fbc02d', '#f9a825', '#111827'],
    noche: ['#374151', '#1f2937', '#ffffff'],
    // Indicadores del resumen de ventas.
    ventas: ['#1976d2', '#1565c0', '#ffffff'],
    ingresoBruto: ['#9c27b0', '#7b1fa2', '#ffffff'],
    gananciaNegocio: ['#2e7d32', '#1b5e20', '#ffffff'],
};

function estiloOpcion(valor) {
    if (!colorOpcion[valor]) return undefined;
    const [fondo, encima, color] = colorOpcion[valor];
    return {
        '&.Mui-selected': { backgroundColor: fondo, color },
        '&.Mui-selected:hover': { backgroundColor: encima, color },
    };
}

// Grupo de opciones visibles para elegir una. `data-valor` expone la selección del grupo.
// `minimo` (rem) reparte las opciones según el ancho, en lugar de un número fijo de columnas.
export function opciones({ titulo, valor, cambiar, lista, columnas, minimo, error }) {
    return (
        <Box>
            <Typography variant="subtitle2" color={error ? 'error' : 'text.secondary'} sx={{ mb: 0.5 }}>{titulo}</Typography>
            <ToggleButtonGroup exclusive fullWidth value={valor} aria-label={titulo} data-valor={valor}
                aria-invalid={error ? true : undefined}
                onChange={(_, nuevo) => nuevo && cambiar(nuevo)}
                sx={{
                    display: 'grid', gridTemplateColumns: minimo ? `repeat(auto-fit, minmax(min(100%, ${minimo}rem), 1fr))`
                        : `repeat(${columnas}, minmax(0,1fr))`,
                    gap: 0.75,
                    '& .MuiToggleButton-root': {
                        border: '1px solid !important', borderColor: (error ? '#d32f2f' : '#6b7280') + ' !important',
                        borderRadius: '10px !important', margin: '0 !important',
                    },
                }}>
                {lista.map(([v, texto]) => <ToggleButton key={v} value={v} sx={estiloOpcion(v)}>{texto}</ToggleButton>)}
            </ToggleButtonGroup>
            {error && <Typography variant="caption" color="error" display="block">{error}</Typography>}
        </Box>
    );
}

// Celular: una columna y la acción fija abajo. Escritorio: datos y acción a la izquierda.
export function disenoNota({ datos: encabezados, contenido, resumen, error, accion }) {
    return (
        <Box sx={{
            display: { xs: 'flex', md: 'grid' }, flexDirection: 'column', minHeight: { xs: 'calc(100dvh - 125px)', md: 0 },
            gridTemplateColumns: { md: '340px minmax(0,1fr)' }, gridTemplateRows: { md: 'auto 1fr' },
            gridTemplateAreas: { md: '"datos lista" "accion lista"' }, columnGap: 3, alignItems: { md: 'start' },
        }}>
            <Box sx={{ gridArea: { md: 'datos' } }}>{encabezados}</Box>
            <Box sx={{ gridArea: { md: 'lista' }, flexGrow: 1, pb: 2 }}>{contenido}</Box>
            <Box sx={{
                gridArea: { md: 'accion' }, position: 'sticky', bottom: 0, top: { md: 76 }, zIndex: 2,
                mx: { xs: -1.5, md: 0 }, mb: { xs: -3, md: 0 }, p: 1.5, bgcolor: 'background.paper',
                border: '1px solid', borderColor: 'divider', borderRadius: { md: 1 },
                // Con poca altura o texto muy ampliado la barra deja de ser fija para no tapar el formulario.
                '@media (max-height: 30em)': { position: 'static' },
            }}>
                {error && <Typography variant="body2" color="error" role="alert" sx={{ mb: 1 }}>{error}</Typography>}
                {resumen && <Typography variant="body2" color="text.secondary" aria-live="polite" sx={{ mb: 1 }}>{resumen}</Typography>}
                {accion}
            </Box>
        </Box>
    );
}

// El generador de PNG copia los anchos de pantalla: se fija el área al ancho de la imagen mientras se genera.
export function conAnchoDeImagen(nodo, relleno, generar) {
    const previo = nodo.getAttribute('style');
    Object.assign(nodo.style, { width: '370px', padding: relleno, border: '0' });
    nodo.setAttribute('data-imagen', '');
    return generar().finally(() => {
        nodo.removeAttribute('data-imagen');
        if (previo === null) nodo.removeAttribute('style');
        else nodo.setAttribute('style', previo);
    });
}

export const unidades = n => n + (n === 1 ? ' unidad' : ' unidades');
export const sumar = valores => valores.reduce((total, v) => total + Number(v || 0), 0);

// Filtros de los registros de notas finalizadas. `cambiar` recibe el evento de cada campo.
export function filtrosHistorial({ valores, cambiar, filtrar, limpiar, rotulo = 'Playa', todas = 'Todas' }) {
    const fecha = (etiqueta, name) => (
        <TextField fullWidth size="small" type="date" label={etiqueta} name={name} value={valores[name]}
            onChange={cambiar} InputLabelProps={{ shrink: true }} />
    );
    return (
        <Paper sx={{ p: 1.5, mb: 1.5, display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))' } }}>
            <TextField select fullWidth size="small" label={rotulo} name="playa" value={valores.playa} onChange={cambiar}
                sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                <MenuItem value="">{todas}</MenuItem>
                {['San José', 'Mboi ka´e', 'San Isidro', 'Evento'].map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </TextField>
            {fecha('Desde', 'startDate')}
            {fecha('Hasta', 'endDate')}
            <Box display="flex" gap={1} sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                <Button variant="contained" fullWidth onClick={filtrar}>Filtrar</Button>
                <Button variant="outlined" fullWidth onClick={limpiar}>Limpiar</Button>
            </Box>
        </Paper>
    );
}
