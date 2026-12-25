// Tema único de la aplicación (B11). Fondo claro, tarjetas con borde fino y un color de acción.
import { createTheme } from '@mui/material/styles';

const borde = '#e5e7eb';

export default createTheme({
    palette: {
        primary: { main: '#1d4ed8' },
        background: { default: '#f6f7f9', paper: '#ffffff' },
        text: { primary: '#111827', secondary: '#4b5563' },
        divider: borde,
    },
    shape: { borderRadius: 10 },
    typography: {
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
        h4: { fontSize: '1.5rem', fontWeight: 700 },
        h5: { fontSize: '1.25rem', fontWeight: 700 },
        h6: { fontSize: '1.125rem', fontWeight: 700 },
        subtitle2: { fontSize: '0.8125rem', fontWeight: 600 },
        button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
        MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 44 } } },
        MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
        MuiPaper: {
            defaultProps: { elevation: 0 },
            styleOverrides: { elevation0: { border: '1px solid ' + borde } },
        },
        MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: '#ffffff' } } },
        MuiMenuItem: { styleOverrides: { root: { minHeight: 48 } } },
        MuiPaginationItem: { styleOverrides: { root: { minWidth: 40, height: 40 } } },
        MuiToggleButton: {
            styleOverrides: {
                root: ({ theme }) => ({
                    minHeight: 44, lineHeight: 1.2, padding: '4px 4px', color: theme.palette.text.primary,
                    '&.Mui-selected, &.Mui-selected:hover': {
                        backgroundColor: theme.palette.primary.main, color: '#ffffff',
                    },
                }),
            },
        },
    },
});
