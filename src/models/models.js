// models.js
const bcrypt = require('bcrypt');
const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Usuario = sequelize.define('Usuario', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false
  },
  apellido: {
    type: DataTypes.STRING,
    allowNull: false
  },
  correo: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  contraseña: {
    type: DataTypes.STRING,
    allowNull: false
  },
  fecha_nacimiento: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  codigo_pais: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  telefono: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true
  }
}, {
  tableName: 'usuarios',
  timestamps: true
});

// ---------------------- MODELOS ----------------------
const Diagrama = sequelize.define('Diagrama', {
  id: { 
    type: DataTypes.INTEGER, 
    primaryKey: true, 
    autoIncrement: true 
  },
  nombre: { 
    type: DataTypes.STRING, 
    allowNull: false 
  },
  enlace_invitacion: { 
    type: DataTypes.STRING, 
    allowNull: false 
  },
  activo: { 
    type: DataTypes.BOOLEAN, 
    defaultValue: true 
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'usuarios', key: 'id' },
    onUpdate: 'CASCADE',
    onDelete: 'CASCADE'
  },
  diagrama_json: { 
    type: DataTypes.JSON, 
    allowNull: true 
  }
}, {
  tableName: 'diagramas',
  timestamps: true
});

const Colaborador = sequelize.define('Colaborador', {
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: { model: 'usuarios', key: 'id' },
    onUpdate: 'CASCADE',
    onDelete: 'CASCADE'
  },
  diagramaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: { model: 'diagramas', key: 'id' },
    onUpdate: 'CASCADE',
    onDelete: 'CASCADE'
  },
  activo: { 
    type: DataTypes.BOOLEAN, 
    defaultValue: true 
  }
}, {
  tableName: 'colaboradores',
  timestamps: false
});
// ---------------------- ASOCIACIONES ----------------------
// Usuario ↔ Diagrama (propietario/creador)
Usuario.hasMany(Diagrama, { foreignKey: 'usuarioId' });
Diagrama.belongsTo(Usuario, { foreignKey: 'usuarioId' });

// Usuario ↔ Diagrama (colaboradores activos) con alias
Diagrama.belongsToMany(Usuario, { 
  through: Colaborador,
  as: 'Colaboradores',  // <-- alias para acceder a los colaboradores
  foreignKey: 'diagramaId',
  otherKey: 'usuarioId'
});
Usuario.belongsToMany(Diagrama, { 
  through: Colaborador,
  foreignKey: 'usuarioId',
  otherKey: 'diagramaId'
});
/*
    // Crear usuarios por defecto
    const usuariosPorDefecto = [
      { nombre: 'Juan', apellido: 'Pérez', correo: 'brandonsoldado@gmail.com', contraseña: '12', fecha_nacimiento: '1990-01-01', codigo_pais: 591, telefono: 70123456 },
      { nombre: 'María', apellido: 'González', correo: 'maria@example.com', contraseña: '123456', fecha_nacimiento: '1992-05-15', codigo_pais: 591, telefono: 70123457 },
      { nombre: 'Carlos', apellido: 'Ramírez', correo: 'carlos@example.com', contraseña: '123456', fecha_nacimiento: '1985-09-20', codigo_pais: 591, telefono: 70123458 }
    ];

    for (const u of usuariosPorDefecto) {
      const hashedPassword = await bcrypt.hash(u.contraseña, 10);
      await Usuario.findOrCreate({ 
        where: { correo: u.correo },
        defaults: { ...u, contraseña: hashedPassword }
      });
    }

    console.log('👤 Usuarios por defecto creados');
  } catch (err) {
    console.error('❌ Error al inicializar la base de datos:', err);
  } 
})();
*/

// ---------------------- EXPORTACIÓN ----------------------
module.exports = {
  sequelize,
  Usuario,
  Colaborador,
  Diagrama
};
