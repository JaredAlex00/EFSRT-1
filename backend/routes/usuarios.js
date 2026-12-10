const express = require('express');
const router = express.Router();
const pool = require('../db');
const verificarToken = require('../middleware/auth');
const verificarRol = require('../middleware/roles'); // <-- ¡ESTA ERA LA LÍNEA QUE FALTABA!

router.use(verificarToken);

router.get('/', async (req, res) => {
    if (req.usuario.rol !== 'Administrador') return res.status(403).json({ mensaje: 'Acceso denegado' });
    try {
        const [filas] = await pool.query(`SELECT u.id_usuario, u.nombre_usuario, u.nombre_completo, u.activo, r.nombre as rol FROM usuario u JOIN rol r ON u.id_rol = r.id_rol`);
        res.json(filas);
    } catch (error) { res.status(500).json({ mensaje: 'Error' }); }
});

// Ruta para activar/desactivar un usuario
router.put('/:id/estado', async (req, res) => {
    if (req.usuario.rol !== 'Administrador') return res.status(403).json({ mensaje: 'Acceso denegado' });
    const { activo } = req.body; 
    try {
        await pool.query('UPDATE usuario SET activo = ? WHERE id_usuario = ?', [activo, req.params.id]);
        res.json({ mensaje: 'Estado actualizado' });
    } catch (error) { res.status(500).json({ mensaje: 'Error' }); }
});

// Ver historial de accesos y acciones (Auditoría)
router.get('/logs', verificarRol(['Administrador']), async (req, res) => {
    try {
        const [logs] = await pool.query(`
            SELECT l.id_log, l.accion, l.fecha, u.nombre_completo, u.nombre_usuario 
            FROM log_acceso l 
            JOIN usuario u ON l.id_usuario = u.id_usuario 
            ORDER BY l.fecha DESC LIMIT 50
        `);
        res.json(logs);
    } catch (error) { res.status(500).json({ mensaje: 'Error al obtener logs' }); }
});

// Ruta de Backup
router.get('/backup', verificarRol(['Administrador']), async (req, res) => {
    try {
        const [clientes] = await pool.query('SELECT * FROM cliente');
        const [usuarios] = await pool.query('SELECT id_usuario, nombre_usuario, nombre_completo, id_rol FROM usuario');
        const [visitas] = await pool.query('SELECT * FROM visita');
        
        const backupData = { fecha: new Date(), clientes, usuarios, visitas };
        
        res.setHeader('Content-disposition', 'attachment; filename=atlantic_city_backup.json');
        res.setHeader('Content-type', 'application/json');
        res.send(JSON.stringify(backupData, null, 2));
    } catch (error) { res.status(500).json({ mensaje: 'Error al generar backup' }); }
});

module.exports = router;