const express = require('express');
const router = express.Router();
const pool = require('../db');
const verificarToken = require('../middleware/auth');
const verificarRol = require('../middleware/roles');

router.use(verificarToken);

router.post('/', verificarRol(['Administrador', 'Atencion al Cliente']), async (req, res) => {
    const { id_cliente, monto_gastado, preferencias } = req.body; // preferencias será un array de IDs
    
    const connection = await pool.getConnection(); // Para transacciones
    try {
        await connection.beginTransaction();

        // 1. Insertar visita
        const [visita] = await connection.query(
            'INSERT INTO visita (id_cliente, fecha_visita, monto_gastado) VALUES (?, NOW(), ?)', 
            [id_cliente, monto_gastado]
        );

        // 2. Insertar preferencias (Si enviaste alguna)
        if (preferencias && preferencias.length > 0) {
            for (let id_pref of preferencias) {
                await connection.query(
                    'INSERT INTO visita_preferencia (id_visita, id_preferencia) VALUES (?, ?)',
                    [visita.insertId, id_pref]
                );
            }
        }

        await connection.commit();
        res.status(201).json({ mensaje: 'Visita y preferencias registradas' });
    } catch (error) {
        await connection.rollback(); // Si algo falla, no se guarda nada
        res.status(500).json({ mensaje: 'Error al registrar visita' });
    } finally {
        connection.release();
    }
});

router.get('/cliente/:id', async (req, res) => {
    const [filas] = await pool.query('SELECT * FROM visita WHERE id_cliente = ? ORDER BY fecha_visita DESC', [req.params.id]);
    res.json(filas);
});

module.exports = router;