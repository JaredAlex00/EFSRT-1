require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./db');
const swaggerUi = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');

const app = express();
app.use(cors());
app.use(express.json());

// --- CONFIGURACIÓN DE SWAGGER ---
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: { title: 'API Atlantic City', version: '1.0.0', description: 'Documentación del sistema de gestión' },
        servers: [{ url: 'http://localhost:3000' }],
    },
    apis: ['./routes/*.js'], // Buscará documentación en las rutas
};
const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
// --------------------------------
// --- RUTAS DE LA APLICACIÓN ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/clientes', require('./routes/clientes'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/incidencias', require('./routes/incidencias'));
app.use('/api/promociones', require('./routes/promociones'));
app.use('/api/visitas', require('./routes/visitas'));
app.use('/api/analitica', require('./routes/analitica'));

// Ruta de prueba principal
app.get('/', (req, res) => {
    res.json({ mensaje: 'API de Atlantic City funcionando' });
});

// Ruta de salud (Health Check)
app.get('/api/salud', async (req, res, next) => {
    try {
        const [filas] = await pool.query('SELECT COUNT(*) AS roles FROM rol');
        res.json({
            estado: 'ok',
            roles: filas[0].roles
        });
    } catch (error) {
        next(error); 
    }
});

// --- MIDDLEWARE PARA RUTAS NO ENCONTRADAS (404) ---
app.use((req, res, next) => {
    res.status(404).json({
        estado: 'error',
        mensaje: 'La ruta solicitada no existe en la API'
    });
});

// --- MIDDLEWARE GLOBAL DE MANEJO DE ERRORES ---
app.use((err, req, res, next) => {
    console.error('Error detectado:', err.stack);
    res.status(500).json({
        estado: 'error',
        mensaje: 'Ocurrió un error interno en el servidor'
    });
});

module.exports = app;