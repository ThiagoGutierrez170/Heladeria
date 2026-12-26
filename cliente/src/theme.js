// Tema único de la aplicación (B11). Fondo claro, tarjetas con borde fino y un color de acción.
import { createTheme } from '@mui/material/styles';

const borde = '#d1d5db';
const bordeControl = '#6b7280';
// Anillo de foco visible con teclado, también sobre botones de color.
const foco = { outline: '3px solid #111827', outlineOffset: 2 };

export default createTheme({
    palette: {
        primary: { main: '#1d4ed8' },
        background: { default: '#f6f7f9', paper: '#ffffff' },
        text: { primary: '#111827', secondary: '#374151' },
        divider: borde,
    },
    shape: { borderRadius: 10 },
    typography: {
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
        // En rem, para respetar la ampliación de texto del navegador (16px = 1rem).
        h4: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.25 }, // totales
        h5: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2 }, // título de pantalla
        h6: { fontSize: '1.375rem', fontWeight: 700, lineHeight: 1.3 }, // vendedor
        body1: { fontSize: '1.125rem', lineHeight: 1.45 },
        body2: { fontSize: '1rem', lineHeight: 1.4 },
        caption: { fontSize: '1rem', lineHeight: 1.35 },
        subtitle1: { fontSize: '1.125rem' },
        subtitle2: { fontSize: '1.0625rem', fontWeight: 700 },
        button: { fontSize: '1.125rem', textTransform: 'none', fontWeight: 600, lineHeight: 1.3 },
    },
    components: {
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: { minHeight: 48, '&.Mui-focusVisible': foco },
                sizeSmall: { fontSize: '1rem' },
                sizeLarge: { fontSize: '1.125rem', minHeight: 52 },
                outlined: { borderWidth: 2, '&:hover': { borderWidth: 2 } },
            },
        },
        MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
        MuiPaper: {
            defaultProps: { elevation: 0 },
            styleOverrides: { elevation0: { border: '1px solid ' + borde } },
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: { backgroundColor: '#ffffff', minHeight: 48 },
                // La etiqueta reducida mide 16px: el hueco del borde acompaña ese tamaño.
                notchedOutline: { borderColor: bordeControl, '& legend': { fontSize: 'min(1rem, 5vw)' } },
                // Filtros compactos: conservan 48px de alto.
                inputSizeSmall: { paddingTop: 12, paddingBottom: 12 },
            },
        },
        // El tope en vw evita que una etiqueta quede cortada en un celular con el texto muy ampliado.
        MuiInputLabel: {
            styleOverrides: {
                root: { fontSize: 'min(1.125rem, 5.7vw)', '&.MuiInputLabel-shrink': { fontSize: 'min(1.333rem, 6.7vw)' } },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: { fontSize: '1rem', fontWeight: 600, height: 'auto', minHeight: 30 },
            },
        },
        MuiMenuItem: { styleOverrides: { root: { minHeight: 48 } } },
        MuiPaginationItem: { styleOverrides: { root: { minWidth: 44, height: 44, fontSize: '1.125rem' } } },
        MuiToggleButton: {
            styleOverrides: {
                root: ({ theme }) => ({
                    minHeight: 48, lineHeight: 1.2, padding: '4px 4px', color: theme.palette.text.primary, overflowWrap: 'anywhere',
                    backgroundColor: '#ffffff',
                    '&:hover': { backgroundColor: '#f3f4f6' },
                    '&.Mui-focusVisible': foco,
                    '&.Mui-selected, &.Mui-selected:hover': {
                        backgroundColor: theme.palette.primary.main, color: '#ffffff',
                    },
                    '&.Mui-disabled': { opacity: 0.5 },
                }),
            },
        },
    },
});
