import express from 'express';
import authenticate from '../../middlewares/autenticacion.js';
import autorizar from '../../middlewares/autorizar.js';
import { operacionNota, consultarOperacion } from './operaciones-nota.js';
import { ListaNotasActivas, traerNotaActiva } from './nota-activa.controller.js';
import { Crear, EditarNotaActiva, RecargarCatalogo } from './activas-escritura.controller.js';
import { EditarFinalizado, FinalizarNota } from './cierre.controller.js';
import { ListaNotasFinalizada, ListaNotasSupervisor } from './finalizadas-lista.controller.js';
import { DetalleNota, getDetalleNotaSupervisor, TraerFactura } from './finalizadas-detalle.controller.js';

const NotaRouter = express.Router();
NotaRouter.use(authenticate);

const operacion = autorizar('administrador', 'usuario');
const vistaSupervisor = autorizar('administrador', 'supervisor');

NotaRouter.get('/operaciones/:clave', operacion, consultarOperacion);

// Rutas para las notas activas
NotaRouter.get('/activas', operacion, ListaNotasActivas);
NotaRouter.get('/activas/:id', operacion, traerNotaActiva);
NotaRouter.post('/', operacion, operacionNota('crear', null, Crear));
NotaRouter.put('/activas/:id', operacion, operacionNota('editar', 'activo', EditarNotaActiva));

// Rutas para recargar el catálogo de una nota
NotaRouter.put('/recargar/:id', operacion, operacionNota('recargar', 'activo', RecargarCatalogo));

// Ruta para finalizar una nota activa
NotaRouter.put('/activas/:id/finalizar', operacion, operacionNota('cerrar', 'activo', FinalizarNota));


// Rutas para las notas finalizadas
NotaRouter.get('/finalizadas', operacion, ListaNotasFinalizada);
NotaRouter.get('/finalizadas/supervisor', vistaSupervisor, ListaNotasSupervisor);
NotaRouter.get('/finalizadas/:id/factura', operacion, TraerFactura);
NotaRouter.get('/finalizadas/:id/detalle', operacion, DetalleNota);
NotaRouter.get('/finalizadas/:id/detalle-supervisor', vistaSupervisor, getDetalleNotaSupervisor);
NotaRouter.put('/finalizadas/:id', operacion, operacionNota('corregir', 'finalizado', EditarFinalizado));


// Ruta para eliminar una nota
NotaRouter.delete('/:id', operacion, operacionNota('eliminar'));

export default NotaRouter;
