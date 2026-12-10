const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();
const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;

    /**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Iniciar sesión
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nombre_usuario:
 *                 type: string
 *               contrasena:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login exitoso
 */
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

        await pool.query('INSERT INTO log_acceso (id_usuario, accion) VALUES (?, ?)', [usuario.id_usuario, 'Inicio de sesión exitoso']);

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
// Ruta para auto-registro de clientes
router.post('/register', async (req, res) => {
    const { documento_identidad, nombres, apellidos, correo, contrasena } = req.body;

    if (!documento_identidad || !nombres || !apellidos || !correo || !contrasena) {
        return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // 1. Verificar si el correo o documento ya existen
        const [existe] = await connection.query(
            'SELECT u.id_usuario FROM usuario u LEFT JOIN cliente c ON u.id_usuario = c.id_usuario WHERE u.nombre_usuario = ? OR c.documento_identidad = ?',
            [correo, documento_identidad]
        );
        if (existe.length > 0) {
            throw new Error('El correo o documento ya están registrados');
        }

        // 2. Encriptar contraseña y crear usuario (Rol 4 = Cliente)
        const hash = await bcrypt.hash(contrasena, 10);
        const [resUsuario] = await connection.query(
            'INSERT INTO usuario (id_rol, nombre_usuario, contrasena_hash, nombre_completo) VALUES (4, ?, ?, ?)',
            [correo, hash, `${nombres} ${apellidos}`]
        );

        // 3. Crear el cliente vinculado al usuario
        await connection.query(
            'INSERT INTO cliente (id_usuario, documento_identidad, nombres, apellidos, correo) VALUES (?, ?, ?, ?, ?)',
            [resUsuario.insertId, documento_identidad, nombres, apellidos, correo]
        );

        await connection.commit();
        res.status(201).json({ mensaje: 'Registro exitoso. Ya puedes iniciar sesión.' });
    } catch (error) {
        await connection.rollback();
        res.status(400).json({ mensaje: error.message });
    } finally {
        connection.release();
    }
});
router.post('/logout', async (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
        // Guardar el token en la lista negra por 8 horas (lo que duraba el token)
        const expiracion = new Date();
        expiracion.setHours(expiracion.getHours() + 8);
        await pool.query('INSERT INTO token_blacklist (token, fecha_expiracion) VALUES (?, ?)', [token, expiracion]);
    }
    res.json({ mensaje: 'Sesión cerrada correctamente' });
});
module.exports = router;