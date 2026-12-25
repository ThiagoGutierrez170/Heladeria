import { Navigate, Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Button, CircularProgress, CssBaseline, Paper, ThemeProvider, Typography } from '@mui/material';
import tema from './theme';

// Importación de componentes
import { iniciarCierre, useSesion } from './utils/useSesion';
import { eventoAviso } from './utils/api';
import VendedoresForm from './components/Vendedores/VendedoresForm';
import EditarVendedor from './components/Vendedores/VendedorEditar';
import CrearNota from './components/Notas/CrearNota';
import ListaNotasActivas from './components/Notas/ListaNotasActivas';
import NotaActiva from './components/Notas/NotaActiva';
import EditarNota from './components/Notas/EditarNota';
import RecargarCatalogo from './components/Notas/RecargarCatalogo';
import FinalizarNota from './components/Notas/FinalizarNota';
import Factura from './components/Notas/Factura';
import RegistroFinalizados from './components/Notas/RegistroFinalizados';
import DetalleNota from './components/Notas/DetalleNota';
import Swal from 'sweetalert2';
import Navbar from './components/utils/Navbar';
import Titulo from './components/utils/Titulo';
import Login from './components/Auth/Login';
import RutaPrivada from './components/utils/RutaPrivada';
import RouteError from './components/utils/RouteError';
import ListaUsuario from './components/Usuarios/ListaUsuario';
import EditarUsuario from './components/Usuarios/EditarUsuario';
import CrearUsuario from './components/Usuarios/CrearUsuario';
import RegistroFinalizadosS from './components/Notas/Supervisores/RegistroNotas';
import DetalleNotaS from './components/Notas/Supervisores/DetalleNota';
import CrearHelado from './components/Helados/CrearHelado';
import ListaHelados from './components/Helados/ListaHelados';
import EditarHelado from './components/Helados/EditarHelado';
import ListaVendedores from './components/Vendedores/VendedoresList';
import Home from './components/Home/Home.jsx';
import EditarFinalizado from './components/Notas/EditarFinalizado.jsx';
import ResumenVentas from './components/Ventas/ResumenVentas';

const App = () => {
  const { token, rol: usuarioRol, cerrando, error, reintentar } = useSesion();
  const [aviso, setAviso] = useState('');
  const { pathname } = useLocation();
  useEffect(() => {
    return () => { if (Swal.getPopup()) Swal.close(); };
  }, [token, cerrando]);

  useEffect(() => {
    const mostrar = evento => setAviso(evento.detail);
    window.addEventListener(eventoAviso, mostrar);
    return () => window.removeEventListener(eventoAviso, mostrar);
  }, []);
  useEffect(() => {
    if (pathname === '/logout' && token && !cerrando) iniciarCierre();
  }, [pathname, token, cerrando]);

  const contenido = () => {
  if (!token) return pathname === '/login'
    ? <>{aviso && <Typography role="alert" color="error" align="center" p={1}>{aviso}</Typography>}<Login alIngresar={() => setAviso('')} /></>
    : <Navigate to="/login" replace />;
  if (error) return <Box display="flex" justifyContent="center" p={2} mt={6}>
    <Paper role="alert" sx={{ p: 3, textAlign: 'center', maxWidth: 420, width: '100%' }}>
      <Typography mb={2}>{cerrando ? 'No se pudo confirmar el cierre de sesión.' : 'No se pudo verificar la sesión.'}</Typography>
      <Button variant="contained" onClick={reintentar}>Reintentar</Button>
    </Paper>
  </Box>;
  if (!usuarioRol || cerrando || pathname === '/logout') {
    return <Box role="status" display="flex" flexDirection="column" alignItems="center" gap={2} py={8}>
      <CircularProgress />
      <Typography>{cerrando ? 'Cerrando sesión…' : 'Verificando sesión…'}</Typography>
    </Box>;
  }

  return (
    <>
      <Titulo />

      <Navbar usuarioRol={usuarioRol} />
      {aviso && <Paper role="alert" sx={{ mx: 1.5, mt: 1.5, p: 1.5, display: 'flex', alignItems: 'center', gap: 1, borderColor: 'warning.main' }}>
        <Typography variant="body2" sx={{ flex: 1 }}>{aviso}</Typography>
        <Button onClick={() => setAviso('')}>Cerrar aviso</Button>
      </Paper>}

      <Routes>
        {/* Ruta pública para Login */}
        <Route path="/login" element={<Navigate to="/" replace />} />

        {/* Rutas protegidas */}
        <Route path="/" element={usuarioRol === 'supervisor' ? <Navigate to="/S-registro-finalizados" replace /> : <Home />} />
        <Route element={<RutaPrivada permitida={usuarioRol !== 'supervisor'} />}>
            <Route path="/vendedores" element={<ListaVendedores />} />
            <Route path="/agregar-vendedor" element={<VendedoresForm />} />
            <Route path="/editar-vendedor/:id" element={<EditarVendedor />} />
            <Route path="/notas-activas" element={<ListaNotasActivas />} />
            <Route path="/nota-activa/:id" element={<NotaActiva />} />
            <Route path="/editar-nota/:id" element={<EditarNota />} />
            <Route path="/recargar-catalogo/:id" element={<RecargarCatalogo />} />
            <Route path="/finalizar-nota/:id" element={<FinalizarNota />} />
            <Route path="/factura/:id" element={<Factura />} />
            <Route path="/registro-finalizados" element={<RegistroFinalizados />} />
            <Route path="/nota-detalle/:id" element={<DetalleNota />} />
            <Route path="/agregar-nota" element={<CrearNota />} />
            <Route path="/editar-finalizado/:id" element={<EditarFinalizado />} />

            <Route path="/agregar-helado" element={<CrearHelado />} />
            <Route path="/helados" element={<ListaHelados usuarioRol={usuarioRol} />} />
            <Route path="/editar-helado/:id" element={<EditarHelado />} />
            <Route path="/resumen-ventas" element={<ResumenVentas />} />

        </Route>

        <Route element={<RutaPrivada permitida={usuarioRol === 'administrador'} />}>
            <Route path="/usuarios" element={<ListaUsuario />} />
            <Route path="/usuario-editar/:id" element={<EditarUsuario />} />
            <Route path="/crear-usuario" element={<CrearUsuario />} />
        </Route>

        {/* Rutas para los supervisores */}
        <Route element={<RutaPrivada permitida={usuarioRol !== 'usuario'} />}>
            <Route path="/S-registro-finalizados" element={<RegistroFinalizadosS />} />
            <Route path="/S-detalle-nota/:id" element={<DetalleNotaS />} />
        </Route>

        <Route path="*" element={<RouteError />} />
      </Routes>
    </>
  );
  };

  return (
    <ThemeProvider theme={tema}>
      <CssBaseline />
      {contenido()}
    </ThemeProvider>
  );
};

export default App;
