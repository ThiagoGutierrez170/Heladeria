import { Link, Outlet } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';

export default function RutaPrivada({ permitida }) {
  return permitida ? <Outlet /> : <Box display="flex" justifyContent="center" p={2} mt={4}>
    <Paper role="alert" sx={{ p: 3, textAlign: 'center', maxWidth: 420, width: '100%' }}>
      <Typography mb={2}>Acceso prohibido para esta cuenta.</Typography>
      <Button component={Link} to="/" variant="contained">Volver al inicio</Button>
    </Paper>
  </Box>;
}
