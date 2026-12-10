const express = require('express');
const router = express.Router();
const pool = require('../db');
const verificarToken = require('../middleware/auth');

router.use(verificarToken);

router.get('/resumen', async (req, res) => {
    try {
        // Total de clientes activos
        const [clientes] = await pool.query('SELECT COUNT(*) as total FROM cliente WHERE activo = 1');
        // Total de visitas y dinero recaudado
        const [visitas] = await pool.query('SELECT COUNT(*) as total_visitas, SUM(monto_gastado) as total_dinero FROM visita');
        // Promociones activas
        const [promos] = await pool.query('SELECT COUNT(*) as total_promos FROM promocion WHERE estado = "ACTIVA"');

        res.json({
            clientes: clientes[0].total,
            visitas: visitas[0].total_visitas || 0,
            dinero: visitas[0].total_dinero || 0,
            promociones: promos[0].total_promos
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error en analítica' });
    }
});
router.get('/mis-estadisticas', async (req, res) => {
    try {
        const [visitas] = await pool.query('SELECT COUNT(*) as total, SUM(monto_gastado) as gasto FROM visita v JOIN cliente c ON v.id_cliente = c.id_cliente WHERE c.id_usuario = ?', [req.usuario.id]);
        const [promos] = await pool.query('SELECT COUNT(*) as total FROM promocion WHERE estado = "ACTIVA"');
        res.json({ 
            visitas: visitas[0].total || 0, 
            gasto: visitas[0].gasto || 0, 
            promos: promos[0].total 
        });
    } catch (error) { res.status(500).json({ mensaje: 'Error' }); }
});
module.exports = router;