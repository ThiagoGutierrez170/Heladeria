import express from 'express';
import authenticate from '../../middlewares/autenticacion.js';
import autorizar from '../../middlewares/autorizar.js';
import vendedorController from './vendedores.controller.js';

const vendedorRouter = express.Router();
vendedorRouter.use(authenticate, autorizar('administrador', 'usuario'));

vendedorRouter.get('/', vendedorController.obtenerVendedor);

vendedorRouter.get('/:id', vendedorController.obtenerVendedorPorId);

vendedorRouter.post('/', vendedorController.crearVendedor);

vendedorRouter.put('/:id', vendedorController.actualizarVendedor);

vendedorRouter.delete('/:id', vendedorController.eliminarVendedor);

export default vendedorRouter;