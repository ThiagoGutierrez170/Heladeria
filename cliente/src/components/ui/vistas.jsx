// Piezas visuales compartidas. Son funciones de vista (se llaman, no se montan como <Componente />):
// no tienen estado y así no agregan comprobación de propiedades entre componentes.
import {
    Box, Button, CircularProgress, IconButton, InputBase, MenuItem, Paper, TextField, ToggleButton, ToggleButtonGroup,
    Typography,
} from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Add from '@mui/icons-material/Add';
import Remove from '@mui/icons-material/Remove';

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
            <Typography variant="h5" component="h1" sx={{ flex: 1, minWidth: 0 }}>{titulo}</Typography>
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
        <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1, gridTemplateColumns: `repeat(auto-fit, minmax(${minimo}px, 1fr))` }}>
            {pares.filter(Boolean).map(([rotulo, valor]) => (
                <Box key={rotulo} minWidth={0}>
                    <Typography component="dt" variant="caption" color="text.secondary">{rotulo}</Typography>
                    <Typography component="dd" fontWeight={600} sx={{ m: 0, overflowWrap: 'anywhere' }}>{valor}</Typography>
                </Box>
            ))}
        </Box>
    );
}

export const miniatura = (imagen, lado = 40) => (
    <Box component="img" src={imagen} alt="" sx={{
        width: lado, height: lado, flexShrink: 0, objectFit: 'cover', borderRadius: 1, bgcolor: '#f3f4f6',
        '@media (max-width:340px)': { display: 'none' },
    }} />
);

// Contexto de la nota sobre la que se trabaja.
export const resumenNota = nota => (
    <Paper sx={{ p: 1.5, mb: 1 }}>
        <Typography fontWeight={700}>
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
    const boton = { width: 44, height: 44, borderRadius: 0, color: 'primary.main' };
    return (
        <Box sx={{ flexShrink: 0, textAlign: 'center' }}>
            <Typography variant="caption" color={error ? 'error' : 'text.secondary'} display="block">{etiqueta}</Typography>
            <Box display="flex" alignItems="center" sx={{
                border: '1px solid', borderColor: error ? 'error.main' : '#9ca3af', borderRadius: 1, overflow: 'hidden',
                bgcolor: '#fff', '&:focus-within': { borderColor: 'primary.main', boxShadow: '0 0 0 2px rgba(29,78,216,.35)' },
            }}>
                <IconButton sx={boton} aria-label={'Quitar una unidad: ' + nombre} disabled={actual <= 0}
                    onClick={() => cambiar(String(Math.max(0, Math.floor(actual) - 1)))}>
                    <Remove fontSize="small" />
                </IconButton>
                <InputBase type="number" name={campo} value={valor} placeholder="0" onChange={e => cambiar(e.target.value)}
                    inputProps={{
                        min: 0, max: maximo, step: 1, inputMode: 'numeric', 'aria-label': nombre,
                        'aria-invalid': error || undefined,
                        style: { textAlign: 'center', fontSize: 18, fontWeight: 700, padding: 0, height: 44 },
                    }}
                    sx={{ width: 48, borderLeft: '1px solid #e5e7eb', borderRight: '1px solid #e5e7eb' }} />
                <IconButton sx={boton} aria-label={'Agregar una unidad: ' + nombre}
                    onClick={() => cambiar(String(Math.floor(actual) + 1))}>
                    <Add fontSize="small" />
                </IconButton>
            </Box>
        </Box>
    );
}

// Renglón de producto: imagen, nombre, datos secundarios y el control a la derecha.
export function tarjetaProducto({ clave, imagen, nombre, detalle, resaltado, error, control }) {
    return (
        <Paper component="li" key={clave} sx={{
            display: 'flex', alignItems: 'center', gap: 1, p: 1, minWidth: 0,
            borderColor: error ? 'error.main' : resaltado ? 'primary.main' : 'divider',
        }}>
            {imagen !== undefined && miniatura(imagen)}
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={600} lineHeight={1.25} fontSize="0.95rem" sx={{ overflowWrap: 'anywhere' }}>
                    {nombre}
                </Typography>
                {detalle}
            </Box>
            {control}
        </Paper>
    );
}

export const secundario = (texto, error) => (
    <Typography variant="body2" color={error ? 'error' : 'text.secondary'} lineHeight={1.3}>{texto}</Typography>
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

// Grupo de opciones visibles para elegir una. `data-valor` expone la selección del grupo.
export function opciones({ titulo, valor, cambiar, lista, columnas, error }) {
    return (
        <Box>
            <Typography variant="subtitle2" color={error ? 'error' : 'text.secondary'} sx={{ mb: 0.5 }}>{titulo}</Typography>
            <ToggleButtonGroup exclusive fullWidth value={valor} aria-label={titulo} data-valor={valor}
                aria-invalid={error ? true : undefined}
                onChange={(_, nuevo) => nuevo && cambiar(nuevo)}
                sx={{
                    display: 'grid', gridTemplateColumns: `repeat(${columnas}, minmax(0,1fr))`, gap: 0.75,
                    '& .MuiToggleButton-root': {
                        border: '1px solid !important', borderColor: (error ? '#d32f2f' : '#9ca3af') + ' !important',
                        borderRadius: '10px !important', margin: '0 !important',
                    },
                }}>
                {lista.map(([v, texto]) => <ToggleButton key={v} value={v}>{texto}</ToggleButton>)}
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
            gridTemplateColumns: { md: '320px minmax(0,1fr)' }, gridTemplateRows: { md: 'auto 1fr' },
            gridTemplateAreas: { md: '"datos lista" "accion lista"' }, columnGap: 3, alignItems: { md: 'start' },
        }}>
            <Box sx={{ gridArea: { md: 'datos' } }}>{encabezados}</Box>
            <Box sx={{ gridArea: { md: 'lista' }, flexGrow: 1, pb: 2 }}>{contenido}</Box>
            <Box sx={{
                gridArea: { md: 'accion' }, position: 'sticky', bottom: 0, top: { md: 76 }, zIndex: 2,
                mx: { xs: -1.5, md: 0 }, mb: { xs: -3, md: 0 }, p: 1.5, bgcolor: 'background.paper',
                border: '1px solid', borderColor: 'divider', borderRadius: { md: 1 },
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
    return generar().finally(() => previo === null ? nodo.removeAttribute('style') : nodo.setAttribute('style', previo));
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
