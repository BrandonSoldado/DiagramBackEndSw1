const { Diagrama, Usuario, Colaborador } = require('../models/models');
const { Sequelize } = require('sequelize');
const { v4: uuidv4 } = require('uuid');

const { Op } = require('sequelize');

// Crear un diagrama
// Crear un diagrama
const crearDiagrama = async (req, res) => {
  try {
    const { nombre, usuarioId } = req.body;

    if (!nombre || !usuarioId) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }

    const initialDiagramJSON = { class: "GraphLinksModel", nodeDataArray: [], linkDataArray: [] };

    // 1. Crear el nuevo diagrama (activo por defecto)
    const nuevoDiagrama = await Diagrama.create({
      nombre,
      enlace_invitacion: '', // temporalmente vacío
      usuarioId,
      activo: true,
      diagrama_json: initialDiagramJSON
    });

    // 2. Desactivar todos los demás diagramas de ese usuario
    await Diagrama.update(
      { activo: false },
      {
        where: {
          usuarioId,
          id: { [Op.ne]: nuevoDiagrama.id }
        }
      }
    );

    // 2.1 🔹 También desactivar en Colaborador para ese usuario
    await Colaborador.update(
      { activo: false },
      { where: { usuarioId } }
    );

    // 3. Generar un enlace único con UUID
    const textoExtra = uuidv4().split('-')[0];
    const nombreUrl = nombre.replace(/\s+/g, '-');
    const enlace_invitacion = `https://modelalive.app/diagrama/${nuevoDiagrama.id}/${nombreUrl}?token=${textoExtra}`;

    // 4. Guardar el enlace en el diagrama
    nuevoDiagrama.enlace_invitacion = enlace_invitacion;
    await nuevoDiagrama.save();

    res.status(201).json({
      mensaje: 'Diagrama creado exitosamente',
      diagrama: { 
        id: nuevoDiagrama.id, 
        diagrama_json: nuevoDiagrama.diagrama_json,
        enlace_invitacion: nuevoDiagrama.enlace_invitacion
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el diagrama' });
  }
};



// Obtener un diagrama por id
const obtenerDiagrama = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: 'Falta el id del diagrama' });

    const diagrama = await Diagrama.findByPk(id);
    if (!diagrama) return res.status(404).json({ error: 'Diagrama no encontrado' });

    const usuarioId = diagrama.usuarioId;

    // 1. Desactivar todos los diagramas de ese usuario (menos este)
    await Diagrama.update(
      { activo: false },
      {
        where: {
          usuarioId,
          id: { [Sequelize.Op.ne]: id }
        }
      }
    );

    // 1.1 🔹 Desactivar también en Colaborador para ese usuario
    await Colaborador.update(
      { activo: false },
      { where: { usuarioId } }
    );

    // 2. Activar el diagrama actual
    if (!diagrama.activo) {
      await diagrama.update({ activo: true });
    }

    res.status(200).json({
      diagrama: { id: diagrama.id, diagrama_json: diagrama.diagrama_json }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener el diagrama' });
  }
};



// Guardar diagrama
const guardarDiagrama = async (req, res) => {
  try {
    const { id, diagrama_json } = req.body;

    if (!id || !diagrama_json) {
      return res.status(400).json({ error: 'Faltan datos requeridos: id y diagrama_json' });
    }

    const diagrama = await Diagrama.findByPk(id);
    if (!diagrama) return res.status(404).json({ error: 'Diagrama no encontrado' });

    diagrama.diagrama_json = diagrama_json;
    await diagrama.save();

    res.status(200).json({
      mensaje: 'Diagrama guardado correctamente',
      diagrama: { id: diagrama.id, diagrama_json: diagrama.diagrama_json }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al guardar el diagrama' });
  }
};

// Obtener todos los diagramas de un usuario (solo los creados por él)
const obtenerDiagramas = async (req, res) => {
  try {
    const { usuarioId } = req.body;
    if (!usuarioId) return res.status(400).json({ error: 'Falta el usuarioId' });

    const diagramas = await Diagrama.findAll({
      where: { usuarioId },
      attributes: ['id', 'nombre']
    });

    res.status(200).json({ diagramas });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los diagramas' });
  }
};

// Obtener enlace de invitación
const obtenerEnlaceInvitacion = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: 'Falta el id del diagrama' });
    }

    const diagrama = await Diagrama.findByPk(id, {
      attributes: ['id', 'enlace_invitacion']
    });

    if (!diagrama) {
      return res.status(404).json({ error: 'Diagrama no encontrado' });
    }

    res.status(200).json({ enlace_invitacion: diagrama.enlace_invitacion });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener el enlace de invitación' });
  }
};

// Registrar colaborador mediante enlace de invitación y usuarioId

const registrarColaborador = async (req, res) => {
  try {
    const { enlace_invitacion, usuarioId } = req.body;

    if (!enlace_invitacion || !usuarioId) {
      return res.status(400).json({ error: 'Faltan parámetros: enlace_invitacion o usuarioId' });
    }

    // 🔴 Desactivar todos los diagramas que pertenecen a ese usuario
    await Diagrama.update(
      { activo: false },
      { where: { usuarioId } }
    );

    // Buscar diagrama por enlace
    const diagrama = await Diagrama.findOne({ where: { enlace_invitacion } });
    if (!diagrama) {
      return res.status(404).json({ error: 'Enlace de invitación no válido' });
    }

    // Buscar o crear colaborador
    const [colaborador, created] = await Colaborador.findOrCreate({
      where: { usuarioId, diagramaId: diagrama.id },
      defaults: { activo: true }
    });

    // Si ya existía, asegurarnos de reactivarlo
    if (!created && !colaborador.activo) {
      colaborador.activo = true;
      await colaborador.save();
    }

    res.status(200).json({
      mensaje: created
        ? 'Colaborador registrado correctamente'
        : 'El usuario ya era colaborador, se reactivó su acceso',
      colaborador,
      diagramaId: diagrama.id,   // ✅ id del diagrama en el root
      diagrama_json: diagrama.diagrama_json // ✅ json directo en root también
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar colaborador' });
  }
};


// Desactivar todos los diagramas y colaboraciones de un usuario
const desactivarDiagramasYColaboraciones = async (req, res) => {
  try {
    const { usuarioId } = req.body;
    if (!usuarioId) {
      return res.status(400).json({ error: 'Falta el usuarioId' });
    }

    // 1. Desactivar todos los diagramas del usuario
    await Diagrama.update(
      { activo: false },
      { where: { usuarioId } }
    );

    // 2. Desactivar todas las colaboraciones del usuario
    await Colaborador.update(
      { activo: false },
      { where: { usuarioId } }
    );

    res.status(200).json({
      mensaje: `Se desactivaron todos los diagramas y colaboraciones del usuario con id ${usuarioId}`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al desactivar diagramas y colaboraciones' });
  }
};

// Obtener iniciales de los usuarios (propietario + colaboradores) de un diagrama
const obtenerInicialesUsuariosDiagrama = async (req, res) => {
  try {
    const { diagramaId } = req.body;
    if (!diagramaId) {
      return res.status(400).json({ error: 'Falta el diagramaId' });
    }

    // 1. Buscar el diagrama (sin filtrar activo todavía)
    const diagrama = await Diagrama.findOne({
      where: { id: diagramaId },
      include: [
        {
          model: Usuario,
          attributes: ['id', 'nombre'],
        },
        {
          model: Usuario,
          as: 'Colaboradores',
          attributes: ['id', 'nombre'],
          through: { 
            attributes: [],
            where: { activo: true } // 🔹 solo colaboradores activos
          },
          required: false // permite que no existan colaboradores activos
        }
      ]
    });

    if (!diagrama) {
      return res.status(404).json({ error: 'Diagrama no encontrado' });
    }

    const iniciales = [];

    // 2. Dueño del diagrama → solo si el propio diagrama está activo
    if (diagrama.activo && diagrama.Usuario && diagrama.Usuario.nombre) {
      iniciales.push({
        usuarioId: diagrama.Usuario.id,
        inicial: diagrama.Usuario.nombre.charAt(0).toUpperCase()
      });
    }

    // 3. Colaboradores activos
    diagrama.Colaboradores.forEach(colab => {
      if (colab.nombre) {
        iniciales.push({
          usuarioId: colab.id,
          inicial: colab.nombre.charAt(0).toUpperCase()
        });
      }
    });

    res.status(200).json({ iniciales });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener iniciales de los usuarios del diagrama' });
  }
};




module.exports = {
  crearDiagrama,
  guardarDiagrama,
  obtenerDiagramas,
  obtenerDiagrama,
  obtenerEnlaceInvitacion,
  registrarColaborador,
  desactivarDiagramasYColaboraciones,
  obtenerInicialesUsuariosDiagrama
};
