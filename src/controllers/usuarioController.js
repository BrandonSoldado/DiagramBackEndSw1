const bcrypt = require('bcrypt');
const { Usuario } = require('../models/models');

const jwt = require('jsonwebtoken'); // ✅ Usamos JWT para autenticación


// Validar formato de correo
const validarEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Registrar nuevo usuario
const registrarUsuario = async (req, res) => {
  try {
    const {
      nombre,
      apellido,
      correo,
      contraseña,
      confirmarContraseña,
      fecha_nacimiento,
      telefono,
      codigo_pais // ✅ usamos "codigo_pais" en lugar de "codigo_postal"
    } = req.body;

    // Validación de campos vacíos
    if (!nombre || !apellido || !correo || !contraseña || !confirmarContraseña || !fecha_nacimiento || !telefono || !codigo_pais) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    // Validación de formato de correo
    if (!validarEmail(correo)) {
      return res.status(400).json({ mensaje: 'Formato de correo inválido' });
    }

    // Validación de contraseñas
    if (contraseña !== confirmarContraseña) {
      return res.status(400).json({ mensaje: 'Las contraseñas no coinciden' });
    }

    // Verificar si el correo ya existe
    const usuarioCorreo = await Usuario.findOne({ where: { correo } });
    if (usuarioCorreo) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    // Verificar si el teléfono ya existe
    const usuarioTelefono = await Usuario.findOne({ where: { telefono } });
    if (usuarioTelefono) {
      return res.status(409).json({ mensaje: 'El número de teléfono ya está registrado' });
    }

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(contraseña, 10);

    // Crear nuevo usuario
    const nuevoUsuario = await Usuario.create({
      nombre,
      apellido,
      correo,
      contraseña: hashedPassword,
      fecha_nacimiento,
      telefono,
      codigo_pais
    });

    return res.status(201).json({
      mensaje: 'Usuario registrado exitosamente',
      usuario: {
        id: nuevoUsuario.id,
        nombre: nuevoUsuario.nombre,
        correo: nuevoUsuario.correo
      }
    });

  } catch (error) {
    console.error('Error al registrar usuario:', error);
    return res.status(500).json({ mensaje: 'Error del servidor. Intenta nuevamente.' });
  }
};

// Cambiar contraseña
const cambiarContraseña = async (req, res) => {
  try {
    const { correo, contraseñaActual, nuevaContraseña, confirmarContraseña } = req.body;

    if (!correo || !contraseñaActual || !nuevaContraseña || !confirmarContraseña) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    if (nuevaContraseña !== confirmarContraseña) {
      return res.status(400).json({ mensaje: 'La nueva contraseña y la confirmación no coinciden' });
    }

    const usuario = await Usuario.findOne({ where: { correo } });
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    const coincide = await bcrypt.compare(contraseñaActual, usuario.contraseña);
    if (!coincide) {
      return res.status(400).json({ mensaje: 'La contraseña actual no coincide' });
    }

    usuario.contraseña = await bcrypt.hash(nuevaContraseña, 10);
    await usuario.save();

    return res.status(200).json({ mensaje: 'Contraseña actualizada exitosamente' });

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    return res.status(500).json({ mensaje: 'Error del servidor. Intenta nuevamente.' });
  }
};



// Método para iniciar sesión
const login = async (req, res) => {
  try {
    const { correo, contraseña } = req.body;

    // Validar campos
    if (!correo || !contraseña) {
      return res.status(400).json({ mensaje: 'Correo y contraseña son obligatorios' });
    }

    // Buscar usuario por correo
    const usuario = await Usuario.findOne({ where: { correo } });
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    // Comparar contraseña
    const coincide = await bcrypt.compare(contraseña, usuario.contraseña);
    if (!coincide) {
      return res.status(401).json({ mensaje: 'Contraseña incorrecta' });
    }

    // Generar token JWT
    const token = jwt.sign(
      { id: usuario.id, correo: usuario.correo },
      process.env.JWT_SECRET || 'secreto_super_seguro', // ⚠️ Usa variable de entorno
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      mensaje: 'Inicio de sesión exitoso',
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo
      },
      token
    });

  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return res.status(500).json({ mensaje: 'Error del servidor. Intenta nuevamente.' });
  }
};

module.exports = {
  registrarUsuario,
  cambiarContraseña,
  login
};