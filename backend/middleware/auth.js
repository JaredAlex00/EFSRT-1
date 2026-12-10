const jwt = require('jsonwebtoken');
const pool = require('../db');

module.exports = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ mensaje: 'Token no proporcionado' });

    try {
        // Verificar si el token está en la lista negra (Logout real)
        const [blacklist] = await pool.query('SELECT * FROM token_blacklist WHERE token = ?', [token]);
        if (blacklist.length > 0) {
            return res.status(401).json({ mensaje: 'Sesión cerrada. Inicia sesión de nuevo.' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.usuario = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ mensaje: 'Token inválido o expirado' });
    }
};