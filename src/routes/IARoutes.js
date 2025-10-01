const express = require("express");
/*const { chatWithGroq,obtenerRespuestaGemini } = require("../controllers/IAController");*/
const { obtenerRespuestaGemini,validarNormalizacionGemini } = require("../controllers/IAController");
const router = express.Router();
//router.post("/chatGroq", chatWithGroq);
router.post("/chatGemini", obtenerRespuestaGemini);
router.post("/ValidarNormalizacion", validarNormalizacionGemini);

module.exports = router;
