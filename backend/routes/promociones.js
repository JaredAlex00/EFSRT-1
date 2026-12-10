const express = require('express');
const router = express.Router();
const pool = require('../db');
const verificarToken = require('../middleware/auth');

router.use(verificarToken);

router.get('/', async (req, res) => {
    const [filas] = await pool.query('SELECT * FROM promocion');
    res.json(filas);
});

router.post('/', async (req, res) => {
    const { nombre, descripcion, fecha_inicio, fecha_fin } = req.body;
    await pool.query('INSERT INTO promocion (nombre, descripcion, fecha_inicio, fecha_fin) VALUES (?, ?, ?, ?)', [nombre, descripcion, fecha_inicio, fecha_fin]);
    res.status(201).json({ mensaje: 'Promoción creada' });
});
// Asignar promoción a clientes VIP (Gasto > 500)
router.post('/:id/asignar-vip', async (req, res) => {
    const { id } = req.params;
    try {
        // Buscamos clientes VIP
        const [vips] = await pool.query(`
            SELECT c.id_cliente FROM cliente c 
            JOIN visita v ON c.id_cliente = v.id_cliente 
            GROUP BY c.id_cliente HAVING SUM(v.monto_gastado) >= 500
        `);

        if (vips.length === 0) return res.status(400).json({ mensaje: 'No hay clientes VIP registrados aún' });

        // Asignamos la promo a cada VIP
        for (let vip of vips) {
            await pool.query(
                'INSERT IGNORE INTO promocion_cliente (id_promocion, id_cliente) VALUES (?, ?)',
                [id, vip.id_cliente]
            );
        }
        res.json({ mensaje: `Promoción asignada a ${vips.length} clientes VIP` });
    } catch (error) { res.status(500).json({ mensaje: 'Error al asignar' }); }
});

// Ruta para que el Cliente vea sus promociones
router.get('/mis-promociones', async (req, res) => {
    try {
        const [promos] = await pool.query(`
            SELECT p.* FROM promocion p
            JOIN promocion_cliente pc ON p.id_promocion = pc.id_promocion
            JOIN cliente c ON pc.id_cliente = c.id_cliente
            WHERE c.id_usuario = ?
        `, [req.usuario.id]);
        res.json(promos);
    } catch (error) { res.status(500).json({ mensaje: 'Error' }); }
});
module.exports = router;