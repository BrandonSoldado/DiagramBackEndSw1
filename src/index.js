require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models/models'); // Importa sequelize + todos los modelos
const PORT = process.env.PORT || 3000;

// Conectar a la base de datos y arrancar el servidor
(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos PostgreSQL');

    // 🔹 Sincroniza todas las tablas definidas en models.js
    await sequelize.sync({ force: false }); // force:true recrea tablas
    console.log('📦 Todas las tablas sincronizadas');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
    });
  } catch (err) {
    console.error('❌ Error al conectar la base de datos:', err);
  }
})();
