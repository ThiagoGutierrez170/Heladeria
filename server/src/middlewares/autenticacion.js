import jwt from 'jsonwebtoken';
import Usuario from '../modules/usuarios/usuario.models.js';
import Sesion from '../modules/auth/sesion.models.js';

const idValido = /^[a-f0-9]{24}$/;
const rechazar = res => res.status(401).json({ error: 'Sesión inválida o expirada' });

export default async function authenticate(req, res, next) {
    const bearer = /^Bearer ([^\s]+)$/i.exec(req.header('Authorization') ?? '');
    if (!bearer) return rechazar(res);

    let claims;
    try {
        claims = jwt.verify(bearer[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return rechazar(res);
    }
    if (!Number.isInteger(claims.exp) || !idValido.test(claims.id) || !idValido.test(claims.jti)) {
        return rechazar(res);
    }

    try {
        const sesion = await Sesion.findOne({ _id: claims.jti, usuario: claims.id });
        if (!sesion || sesion.vence.getTime() <= Date.now()) return rechazar(res);
        const usuario = await Usuario.findById(claims.id, 'rol versionSesiones');
        if (!usuario || sesion.version !== usuario.versionSesiones) return rechazar(res);
        req.user = { id: String(usuario._id), rol: usuario.rol };
        req.sesionId = sesion._id;
    } catch {
        return res.status(503).json({ error: 'Servicio de sesión no disponible' });
    }
    next();
}
