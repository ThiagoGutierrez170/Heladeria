import express from 'express';
import authenticate from '../../config/jwt.config.js';
import autorizar from '../../config/autorizar.js';
import { crearUsuario, editarUsuario, eliminarUsuario, listaUsuario, traerUsuario } from '../controllers/usuario.controller.js';

const usuarioRouter = express.Router();
usuarioRouter.use(authenticate, autorizar('administrador'));

usuarioRouter.post('/', crearUsuario);

usuarioRouter.put('/:id', editarUsuario);

usuarioRouter.delete('/:id', eliminarUsuario);

usuarioRouter.get('/lista', listaUsuario);

usuarioRouter.get('/:id', traerUsuario);

export default usuarioRouter;