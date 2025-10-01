const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

const usuarioRoutes = require("./routes/usuarioRoutes");
const diagramaRoutes = require("./routes/diagramaRoutes");
const IARoutes = require("./routes/IARoutes");

const app = express();

// Middlewares
app.use(cors());
app.use(bodyParser.json());

// Rutas
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/diagramas", diagramaRoutes);
app.use("/api/ia", IARoutes);

// Ruta base
app.get("/", (req, res) => {
  res.json({ message: "API funcionando 🚀" });
});

module.exports = app;
