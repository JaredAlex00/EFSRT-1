const express = require('express');
const router = express.Router();
const pool = require('../db');
const verificarToken = require('../middleware/auth');

router.use(verificarToken);

router.get('/', async (req, res) => {
    try {
        const [filas] = await pool.query(`
            SELECT i.id_incidencia, i.descripcion, i.estado, i.fecha_registro, 
                   c.nombres, c.apellidos, u.nombre_completo as agente
            FROM incidencia i 
            JOIN cliente c ON i.id_cliente = c.id_cliente
            JOIN usuario u ON i.id_usuario_registro = u.id_usuario
            ORDER BY i.fecha_registro DESC
        `);
        res.json(filas);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener incidencias' });
    }
});

router.post('/', async (req, res) => {
    const { id_cliente, descripcion } = req.body;
    try {
        await pool.query(
            'INSERT INTO incidencia (id_cliente, id_usuario_registro, descripcion) VALUES (?, ?, ?)', 
            [id_cliente, req.usuario.id, descripcion]
        );
        res.status(201).json({ mensaje: 'Incidencia registrada' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al registrar' });
    }
});

router.put('/:id', async (req, res) => {
    const { estado } = req.body;
    try {
        await pool.query('UPDATE incidencia SET estado = ? WHERE id_incidencia = ?', [estado, req.params.id]);
        res.json({ mensaje: 'Estado actualizado' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar' });
    }
});

module.exports = router;