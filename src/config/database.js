require('dotenv').config(); // ✅ Carga variables de entorno

const { Sequelize } = require('sequelize');

// ✅ Opcional: puedes dejar estos console.log para depurar
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD);
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PORT:', process.env.DB_PORT);

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  String(process.env.DB_PASSWORD), // ✅ Convertimos a string por seguridad
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    dialect: 'postgres',
    logging: false // ✅ Evita mostrar cada SQL en consola
  }
);

module.exports = sequelize;
