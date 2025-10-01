const express = require('express');
const router = express.Router();
const {
  crearDiagrama,
  guardarDiagrama,
  obtenerDiagramas,
  obtenerDiagrama,
  obtenerEnlaceInvitacion,
  registrarColaborador,
  desactivarDiagramasYColaboraciones,
  obtenerInicialesUsuariosDiagrama
} = require('../controllers/modelsController');

// POST para crear un nuevo diagrama (body: { nombre, usuarioId })
router.post('/crear', crearDiagrama);

// PUT para guardar/actualizar diagrama (body: { id, diagrama_json })
router.put('/guardar', guardarDiagrama);

// POST para obtener diagramas de un usuario (body: { usuarioId })
router.post('/obtener_diagramas', obtenerDiagramas);

// POST para obtener un diagrama por id (body: { id })
router.post('/obtener_diagrama', obtenerDiagrama);

// POST para obtener enlace de invitación de un diagrama (body: { id })
router.post('/obtener_enlace', obtenerEnlaceInvitacion);

// POST para registrar colaborador (body: { enlace_invitacion, usuarioId })
router.post('/registrar_colaborador', registrarColaborador);

// 🔹 POST para desactivar todos los diagramas y colaboraciones de un usuario (body: { usuarioId })
router.post('/desactivar_todo', desactivarDiagramasYColaboraciones);

// 🔹 POST para obtener iniciales de propietario + colaboradores (body: { diagramaId })
router.post('/obtener_iniciales', obtenerInicialesUsuariosDiagrama);


module.exports = router;
