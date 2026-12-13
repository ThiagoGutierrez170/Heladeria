import express from 'express';
import authenticate from '../../config/jwt.config.js';
import autorizar from '../../config/autorizar.js';
import vendedorController from '../controllers/vendedores.controller.js';

const vendedorRouter = express.Router();
vendedorRouter.use(authenticate, autorizar('administrador', 'usuario'));

vendedorRouter.get('/', vendedorController.obtenerVendedor);

vendedorRouter.get('/:id', vendedorController.obtenerVendedorPorId);

vendedorRouter.post('/', vendedorController.crearVendedor);

vendedorRouter.put('/:id', vendedorController.actualizarVendedor);

vendedorRouter.delete('/:id', vendedorController.eliminarVendedor);

export default vendedorRouter;