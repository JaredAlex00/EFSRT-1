const express = require('express');
const router = express.Router();
const pool = require('../db');
const verificarToken = require('../middleware/auth');
const verificarRol = require('../middleware/roles');
const { validarCliente } = require('../middleware/validators');

router.use(verificarToken);

// Listar clientes con paginación y búsqueda
router.get('/', verificarRol(['Administrador', 'Atencion al Cliente', 'Gerente de Marketing']), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;

        const [filas] = await pool.query(
            `SELECT c.*, IFNULL(SUM(v.monto_gastado), 0) as total_gastado 
            FROM cliente c 
            LEFT JOIN visita v ON c.id_cliente = v.id_cliente
            WHERE c.activo = 1 AND (c.nombres LIKE ? OR c.apellidos LIKE ? OR c.documento_identidad LIKE ?) 
            GROUP BY c.id_cliente
            ORDER BY c.id_cliente DESC LIMIT ? OFFSET ?`,
            [`%${search}%`, `%${search}%`, `%${search}%`, limit, offset]
        );
       
        const [total] = await pool.query('SELECT COUNT(*) as total FROM cliente WHERE activo = 1');
        
        res.json({
            data: filas,
            totalPages: Math.ceil(total[0].total / limit),
            currentPage: page
        });
    } catch (error) { res.status(500).json({ mensaje: 'Error al obtener clientes' }); }
});

// Registrar cliente (con validaciones)
router.post('/', verificarRol(['Administrador', 'Atencion al Cliente']), validarCliente, async (req, res) => {
    const { documento_identidad, nombres, apellidos, telefono, correo, direccion } = req.body;
    try {
        await pool.query(
            `INSERT INTO cliente (documento_identidad, nombres, apellidos, telefono, correo, direccion) VALUES (?, ?, ?, ?, ?, ?)`,
            [documento_identidad, nombres, apellidos, telefono || null, correo || null, direccion || null]
        );
        res.status(201).json({ mensaje: 'Cliente registrado' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ mensaje: 'El documento ya existe' });
        res.status(500).json({ mensaje: 'Error al registrar' });
    }
});

// Eliminar (Solo Admin usando Middleware)
router.delete('/:id', verificarRol(['Administrador']), async (req, res) => {
    await pool.query('UPDATE cliente SET activo = 0 WHERE id_cliente = ?', [req.params.id]);
    res.json({ mensaje: 'Cliente desactivado' });
});

module.exports = router;