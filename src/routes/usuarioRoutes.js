const express = require('express');
const router = express.Router();
const { registrarUsuario, cambiarContraseña, login } = require('../controllers/usuarioController');


// Ruta POST para registrar usuario
router.post('/registrar', registrarUsuario);

// Ruta PUT para cambiar contraseña
router.put('/cambiar-password', cambiarContraseña);
router.post('/login', login);
module.exports = router;
