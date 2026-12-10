const verificarRol = (rolesPermitidos) => {
    return (req, res, next) => {
        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({ mensaje: 'Acceso denegado: No tienes los permisos necesarios' });
        }
        next();
    };
};

module.exports = verificarRol;