import express from 'express';
import authenticate from '../../middlewares/autenticacion.js';
import autorizar from '../../middlewares/autorizar.js';
import { crearUsuario, editarUsuario, eliminarUsuario, listaUsuario, traerUsuario } from './usuario.controller.js';

const usuarioRouter = express.Router();
usuarioRouter.use(authenticate, autorizar('administrador'));

usuarioRouter.post('/', crearUsuario);

usuarioRouter.put('/:id', editarUsuario);

usuarioRouter.delete('/:id', eliminarUsuario);

usuarioRouter.get('/lista', listaUsuario);

usuarioRouter.get('/:id', traerUsuario);

export default usuarioRouter;