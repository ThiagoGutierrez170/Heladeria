import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { datos } from '../ui/vistas';

const InfoModal = ({ open, onClose, vendedor }) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth fullScreen={fullScreen}>
            <DialogTitle>Detalles del vendedor</DialogTitle>
            <DialogContent dividers>
                {datos([
                    ['Nombre', vendedor?.nombre],
                    ['Apellido', vendedor?.apellido],
                    ['C.I.', vendedor?.ci],
                    ['Año de nacimiento', vendedor?.anioNacimiento ?? 'Sin dato'],
                    ['Estado', vendedor?.estado ? 'Activo' : 'Inactivo'],
                ], 200)}
            </DialogContent>
            <DialogActions sx={{ p: 1.5 }}>
                <Button variant="contained" onClick={onClose} fullWidth={fullScreen}>Cerrar</Button>
            </DialogActions>
        </Dialog>
    );
};

export default InfoModal;
