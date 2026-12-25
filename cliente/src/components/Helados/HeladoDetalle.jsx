import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { datos } from '../ui/vistas';
import { enGuaranies } from '../../utils/precios';

const HeladoDetalle = ({ open, onClose, helado }) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth fullScreen={fullScreen}>
            <DialogTitle>Detalles del producto</DialogTitle>
            <DialogContent dividers>
                {datos([
                    ['Nombre', helado?.nombre],
                    ['Imagen url', helado?.imagen],
                    ['Costo', enGuaranies(helado?.costo)],
                    ['Precio base', enGuaranies(helado?.precioBase)],
                    ['Precio venta', enGuaranies(helado?.precioVenta)],
                    ['Tipo', helado?.tipo],
                    ['Estado', helado?.estado ? 'Activo' : 'Inactivo'],
                ], 200)}
            </DialogContent>
            <DialogActions sx={{ p: 1.5 }}>
                <Button variant="contained" onClick={onClose} fullWidth={fullScreen}>Cerrar</Button>
            </DialogActions>
        </Dialog>
    );
};

export default HeladoDetalle;
