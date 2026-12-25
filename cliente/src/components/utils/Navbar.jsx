import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    AppBar,
    Box,
    Toolbar,
    IconButton,
    Typography,
    Tooltip,
    ListItemIcon,
    Menu,
    MenuItem,
    Avatar,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import IceCreamIcon from '@mui/icons-material/Icecream'; // Icono para Helados
import PeopleIcon from '@mui/icons-material/People'; // Icono para Vendedores
import NoteIcon from '@mui/icons-material/Note'; // Icono para Notas
import PersonIcon from '@mui/icons-material/Person'; // Icono para Usuarios
import AssignmentIcon from '@mui/icons-material/Assignment'; // Icono para Registro de Notas
import BarChartIcon from '@mui/icons-material/BarChart'; // Icono para Resumen de ventas
import { iniciarCierre } from '../../utils/useSesion';

const Navbar = ({ usuarioRol }) => {
    const [anchorElUser, setAnchorElUser] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const { pathname } = useLocation();
    const gestion = usuarioRol === 'administrador' || usuarioRol === 'usuario';
    // Secciones visibles según el rol (D02).
    const secciones = [
        gestion && ['/helados', 'Productos', IceCreamIcon],
        gestion && ['/vendedores', 'Vendedores', PeopleIcon],
        gestion && ['/notas-activas', 'Notas Activas', NoteIcon],
        gestion && ['/registro-finalizados', 'Notas Finalizadas', AssignmentIcon],
        gestion && ['/resumen-ventas', 'Resumen de ventas', BarChartIcon],
        (usuarioRol === 'supervisor' || usuarioRol === 'administrador')
            && ['/S-registro-finalizados', 'Notas Finalizadas (Sup)', AssignmentIcon],
        usuarioRol === 'administrador' && ['/usuarios', 'Usuarios', PersonIcon],
    ].filter(Boolean);

    // Función para abrir/cerrar el menú lateral
    const toggleDrawer = () => {
        setDrawerOpen(!drawerOpen);
    };

    // Función para cerrar el menú lateral explícitamente
    const closeDrawer = () => {
        setDrawerOpen(false);
    };

    // Función para abrir el menú del usuario
    const handleOpenUserMenu = (event) => {
        setAnchorElUser(event.currentTarget);
    };

    // Función para cerrar el menú del usuario
    const handleCloseUserMenu = () => {
        setAnchorElUser(null);
    };

    // Función para cerrar sesión
    const handleLogout = () => {
        iniciarCierre();
    };

    return (
        <>
            <AppBar position="fixed" color="inherit" elevation={0}
                sx={{ zIndex: 1201, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Toolbar sx={{ gap: 1 }}>
                    <IconButton color="inherit" aria-label="Menú de navegación" onClick={toggleDrawer} edge="start">
                        <MenuIcon />
                    </IconButton>
                    <IceCreamIcon color="primary" sx={{ '@media (max-width:419px)': { display: 'none' } }} />
                    <Typography variant="h6" component={Link} to="/"
                        sx={{ flexGrow: 1, minWidth: 0, fontSize: 'min(1.25rem, 5.4vw)', lineHeight: 1.15, textDecoration: 'none', color: 'inherit' }}>
                        Gestión de Inventario
                    </Typography>
                    <Tooltip title="Abrir configuración">
                        <IconButton aria-label="Menú de sesión" onClick={handleOpenUserMenu} sx={{ p: 0.5 }}>
                            <Avatar alt="Usuario" sx={{ width: 34, height: 34 }} />
                        </IconButton>
                    </Tooltip>
                    <Menu anchorEl={anchorElUser} open={Boolean(anchorElUser)} onClose={handleCloseUserMenu}>
                        <MenuItem onClick={handleLogout}>Cerrar Sesión</MenuItem>
                    </Menu>
                </Toolbar>
            </AppBar>
            {/* Reserva el alto de la barra fija. */}
            <Toolbar />

            <Drawer anchor="left" open={drawerOpen} onClose={toggleDrawer}>
                <Toolbar />
                <Box component="nav" aria-label="Secciones" sx={{ minWidth: 250 }}>
                    <List>
                        {secciones.map(([ruta, texto, Icono]) => (
                            <ListItem key={ruta} disablePadding>
                                <ListItemButton component={Link} to={ruta} selected={pathname === ruta}
                                    aria-current={pathname === ruta ? 'page' : undefined} onClick={closeDrawer}>
                                    <ListItemIcon sx={{ minWidth: 40 }}><Icono /></ListItemIcon>
                                    <ListItemText primary={texto} />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                </Box>
            </Drawer>
        </>
    );
};

export default Navbar;