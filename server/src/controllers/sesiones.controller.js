import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Usuario from '../models/usuario.models.js';
import Sesion from '../models/sesion.models.js';

const semana = 7 * 24 * 60 * 60;
const invalido = res => res.status(401).json({ error: 'Credenciales inválidas' });
const indisponible = res => res.status(503).json({ error: 'Servicio de sesión no disponible' });

export async function login(req, res) {
    const { correo, contraseña } = req.body ?? {};
    if (typeof correo !== 'string' || !correo || typeof contraseña !== 'string' || !contraseña) {
        return invalido(res);
    }
    try {
        const usuario = await Usuario.findOne({ correo });
        if (!usuario || !await bcrypt.compare(contraseña, usuario.contraseña)) return invalido(res);

        const exp = Math.floor(Date.now() / 1000) + semana;
        const sesion = new Sesion({
            usuario: usuario._id, version: usuario.versionSesiones, vence: new Date(exp * 1000)
        });
        const token = jwt.sign({ id: usuario._id, jti: String(sesion._id), exp }, process.env.JWT_SECRET,
            { algorithm: 'HS256' });
        await sesion.save();
        res.set('Cache-Control', 'no-store');
        return res.json({ message: 'Inicio de sesión exitoso', token,
            usuario: { id: usuario._id, nombreUsuario: usuario.nombreUsuario, rol: usuario.rol } });
    } catch {
        return indisponible(res);
    }
}

export async function logout(req, res) {
    try {
        await Sesion.deleteOne({ _id: req.sesionId, usuario: req.user.id });
        return res.json({ message: 'Sesión cerrada exitosamente' });
    } catch {
        return indisponible(res);
    }
}

export function verificarSesion(req, res) {
    res.set('Cache-Control', 'no-store');
    return res.json({ message: 'Sesión válida', usuario: req.user });
}
