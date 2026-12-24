import { operacionNota, consultarOperacion } from '../controllers/operaciones-nota.js';
import express from 'express';
import notaController from '../controllers/notas.controller.js';
import authenticate from '../../config/jwt.config.js';
import autorizar from '../../config/autorizar.js';

const NotaRouter = express.Router();
NotaRouter.use(authenticate);

const operacion = autorizar('administrador', 'usuario');
const vistaSupervisor = autorizar('administrador', 'supervisor');

NotaRouter.get('/operaciones/:clave', operacion, consultarOperacion);

// Rutas para las notas activas
NotaRouter.get('/activas', operacion, notaController.ListaNotasActivas);
NotaRouter.get('/activas/:id', operacion, notaController.TraerNotaActiva);
NotaRouter.post('/', operacion, operacionNota('crear', null, notaController.Crear));
NotaRouter.put('/activas/:id', operacion, operacionNota('editar', 'activo', notaController.EditarNotaActiva));

// Rutas para recargar el catálogo de una nota
NotaRouter.put('/recargar/:id', operacion, operacionNota('recargar', 'activo', notaController.RecargarCatalogo));

// Ruta para finalizar una nota activa
NotaRouter.put('/activas/:id/finalizar', operacion, operacionNota('cerrar', 'activo', notaController.FinalizarNota));


// Rutas para las notas finalizadas
NotaRouter.get('/finalizadas', operacion, notaController.ListaNotasFinalizada);
NotaRouter.get('/finalizadas/supervisor', vistaSupervisor, notaController.ListaNotasSupervisor);
NotaRouter.get('/finalizadas/:id/factura', operacion, notaController.TraerFactura);
NotaRouter.get('/finalizadas/:id/detalle', operacion, notaController.DetalleNota);
NotaRouter.get('/finalizadas/:id/detalle-supervisor', vistaSupervisor, notaController.getDetalleNotaSupervisor);
NotaRouter.put('/finalizadas/:id', operacion, operacionNota('corregir', 'finalizado', notaController.EditarFinalizado));
//NotaRouter.post('/migrar-notas-viejas', notaController.MigrarNotasViejas);
//NotaRouter.post('/migrar-turno-clima', notaController.MigrarTurnoYClima);


// Ruta para eliminar una nota
NotaRouter.delete('/:id', operacion, operacionNota('eliminar'));

export default NotaRouter;
