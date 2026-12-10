const { body, validationResult } = require('express-validator');

const validarResultados = (req, res, next) => {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
        return res.status(400).json({ mensaje: 'Error de validación', errores: errores.array() });
    }
    next();
};

const validarCliente = [
    body('documento_identidad').isNumeric().withMessage('El documento debe ser numérico').notEmpty(),
    body('nombres').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('apellidos').trim().notEmpty().withMessage('El apellido es obligatorio'),
    body('correo').optional({ checkFalsy: true }).isEmail().withMessage('Formato de correo inválido'),
    validarResultados
];

const validarLogin = [
    body('nombre_usuario').trim().notEmpty().withMessage('El usuario es obligatorio'),
    body('contrasena').notEmpty().withMessage('La contraseña es obligatoria'),
    validarResultados
];

module.exports = { validarCliente, validarLogin };