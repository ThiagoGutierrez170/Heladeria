export default function autorizar(...roles) {
    return (req, res, next) => {
        if (roles.includes(req.user.rol)) return next();
        return res.status(403).json({ error: 'Acceso denegado' });
    };
}
