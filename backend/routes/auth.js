const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();
const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;

router.post('/login', async (req, res) => {
    // Ahora aceptamos que el usuario ingrese su "usuario" (nombre) o su "correo"
    const { nombre_usuario, contrasena } = req.body; 

    if (
        typeof nombre_usuario !== 'string' ||
        typeof contrasena !== 'string' ||
        !nombre_usuario.trim() || !contrasena
    ) {
        return res.status(400).json({
            mensaje: 'Usuario/Correo y contraseña son obligatorios'
        });
    }

    try {
        // Buscamos por nombre_usuario O por el correo del cliente
        const [filas] = await pool.query(
            `SELECT u.id_usuario, u.contrasena_hash, u.nombre_completo,
                    u.activo, u.intentos_fallidos, u.bloqueado_hasta,
                    r.nombre AS rol
            FROM usuario u
            LEFT JOIN cliente c ON u.id_usuario = c.id_usuario
            JOIN rol r ON r.id_rol = u.id_rol
            WHERE u.nombre_usuario = ? OR c.correo = ?`,
            [nombre_usuario.trim(), nombre_usuario.trim()]
        );

        const usuario = filas[0];

        if (!usuario || !usuario.activo) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        if (usuario.bloqueado_hasta &&
            new Date(usuario.bloqueado_hasta) > new Date()) {
            return res.status(423).json({
                mensaje: 'Cuenta bloqueada temporalmente. Intente más tarde'
            });
        }

        const correcta = await bcrypt.compare(contrasena, usuario.contrasena_hash);

        if (!correcta) {
            const intentos = Number(usuario.intentos_fallidos) + 1;

            if (intentos >= MAX_INTENTOS) {
                await pool.query(
                    `UPDATE usuario SET intentos_fallidos = 0,
                        bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? MINUTE)
                    WHERE id_usuario = ?`,
                    [MINUTOS_BLOQUEO, usuario.id_usuario]
                );
            } else {
                await pool.query(
                    'UPDATE usuario SET intentos_fallidos = ? WHERE id_usuario = ?',
                    [intentos, usuario.id_usuario]
                );
            }
            return res.status(401).json({ mensaje: 'Credenciales incorrectas' });
        }

        // Login exitoso: reseteamos intentos
        await pool.query(
            `UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL
            WHERE id_usuario = ?`,
            [usuario.id_usuario]
        );

        const token = jwt.sign(
            { id: usuario.id_usuario, rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            token,
            usuario: {
                id: usuario.id_usuario,
                nombre_completo: usuario.nombre_completo,
                rol: usuario.rol
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error del servidor' });
    }
});

module.exports = router;
    }
});

module.exports = router;
