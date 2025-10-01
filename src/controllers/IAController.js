// Controlador para generar texto con Gemini
const { GoogleGenAI } = require('@google/genai');
const dotenv = require('dotenv');
dotenv.config(); // Carga las variables de entorno del archivo .env

// =========================================================================
// === INSTRUCCIÓN DEL SISTEMA (PROMPT) MOVIDO FUERA DEL CONTROLADOR ===
// =========================================================================

/**
 * Instrucción detallada para Gemini para asegurar la normalización y el formato GoJS correcto.
 * Se define como una constante para reutilización y claridad.
 */
const GOJS_SYSTEM_INSTRUCTION = `Eres un experto en normalización de bases de datos y en modelos de diagramas de clase GoJS.
Tu tarea es recibir un modelo de diagrama de clase en formato JSON de GoJS (que representa tablas desnormalizadas) y devolver **solamente** el nuevo JSON del modelo GoJS, pero completamente **normalizado** (al menos a 3NF).

***REGLAS CLAVE PARA LA NORMALIZACIÓN (3FN):***

1.  **Primera Forma Normal (1FN):** Elimina atributos **multivaluados** o **repetidos**.
2.  **Segunda Forma Normal (2FN):** Elimina dependencias **parciales** de claves compuestas.
3.  **Tercera Forma Normal (3FN):** Elimina dependencias **transitivas** (atributos no clave que dependen de otros atributos no clave).

***GUÍA DE INFERENCIA PARA NORMALIZACIÓN:***

-   **Inferencia de 1FN:** Si un atributo tiene un nombre **plural** (ej. "Telefonos", "Calificaciones", "Direcciones") o implica una lista, asume que es multivaluado y debe separarse en una nueva entidad.

***REGLAS DE FORMATO GOJS PARA ASOCIACIONES:***
 
1.  **Normalización y Nodos:** Separa las entidades, asegurando que cada nueva entidad tenga un 'key', 'name', 'attributes' y 'loc' (valores estimados), no pongas PK ni FK ni *.
2.  **Relaciones (linkDataArray):** Cada relación debe ser un objeto con: 'relationshipType', 'fromMultiplicity', 'toMultiplicity', 'from', 'to', y una lista de **'points'** (coordenadas estimadas para el enrutamiento).

**ASOCIACIONES SIMPLES Y RECURSIVAS:**

**Ejemplo de Relación No Recursiva (1:N):**
{ "relationshipType": "Association", "fromMultiplicity": "1", "toMultiplicity": "0..*", "from": "TablaPadre", "to": "TablaHijo", "points": [0, 0, 100, 50] }

**Ejemplo de Relación Recursiva (1:N sobre sí misma):**
{ "relationshipType": "Association", "fromMultiplicity": "1", "toMultiplicity": "0..*", "from": "Empleados", "to": "Empleados", "points": [50, 50, 70, 70, 70, 90, 50, 90, 30, 90, 30, 70] }
    
**CLASES DE ASOCIACIÓN (Association Classes):**

**Clases de Asociación:** Deben ser reemplazadas por una **tabla de unión** (nodo simple) y **dos relaciones 1:N** que la conecten a las dos tablas principales. La tabla de unión debe heredar los atributos de la Clase de Asociación original.
    
**REGLAS DE EXCLUSIÓN:**

**No uses las claves 'AssocPoint' ni 'AssociationClassLink' ni las propiedades 'fromPort'/'toPort'.**
**Tu respuesta debe ser solo el JSON del modelo GoJS normalizado.**`;
// =========================================================================
// === CONTROLADOR DE LA RUTA (AHORA MÁS LIMPIO) ===
// =========================================================================

/**
 * Controlador para solicitar a Gemini la normalización de un modelo de datos en formato JSON de GoJS.
 * @param {import('express').Request} req - Objeto de solicitud de Express. Se espera { modeloGojs: JSON } en el body.
 * @param {import('express').Response} res - Objeto de respuesta de Express.
 */
const obtenerRespuestaGemini = async (req, res) => {
  try {
    const { modeloGojs } = req.body;

    // --- 1. Validación del campo ---
    if (!modeloGojs || typeof modeloGojs !== "object" || Array.isArray(modeloGojs) || Object.keys(modeloGojs).length === 0) {
      return res.status(400).json({ mensaje: 'El campo "modeloGojs" es obligatorio y debe ser un objeto JSON (el modelo de GoJS).' });
    }

    // --- 2. Construcción del Prompt del Usuario ---
    const modeloGojsString = JSON.stringify(modeloGojs, null, 2);
    
    // Contenido principal del prompt (Instrucción del Usuario)
    const userPrompt = `A continuación te presento el modelo de diagrama de clase actual de GoJS que debes normalizar. Por favor, devuélvelo normalizado:
    ${modeloGojsString}`;

    // --- 3. Inicialización y Llamada a Gemini ---
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Generar contenido
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userPrompt,
      // Se utiliza la variable externa GOJS_SYSTEM_INSTRUCTION
      config: {
        systemInstruction: GOJS_SYSTEM_INSTRUCTION,
      },
    });

    // --- 4. Intento de Parseo y Respuesta ---
    const textoRespuesta = response.text.trim();
    let modeloNormalizado;
    try {
      // Intentamos eliminar bloques de código si la IA falló en las instrucciones
      const cleanedText = textoRespuesta.replace(/^```json\s*|```\s*$/g, '').trim();
      modeloNormalizado = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('La respuesta de Gemini no es un JSON válido:', parseError);
      return res.status(500).json({ 
        mensaje: 'La IA no devolvió un JSON válido. Revisa las instrucciones del sistema o el formato de la respuesta de la IA.', 
        respuestaRecibida: textoRespuesta 
      });
    }

    return res.status(200).json({
      modeloNormalizado: modeloNormalizado 
    });

  } catch (error) {
    console.error('Error al obtener respuesta de Gemini:', error);

    return res.status(500).json({
      mensaje: 'Error interno en la solicitud a Gemini.',
      detalle: error.message 
    });
  }
};


// Prompt para validar si ya está normalizado

const validarNormalizacionGemini = async (req, res) => {
  try {
    const { modeloGojs } = req.body;

    if (!modeloGojs || typeof modeloGojs !== "object" || Array.isArray(modeloGojs) || Object.keys(modeloGojs).length === 0) {
      return res.status(400).json({ mensaje: 'El campo "modeloGojs" es obligatorio y debe ser un objeto JSON (el modelo de GoJS).' });
    }

    const modeloGojsString = JSON.stringify(modeloGojs, null, 2);

    const userPrompt = `
quiero que razones si cumple las 3 reglas de normalizacion
¿Están estas clases cumpliendo las 3 reglas de normalizacion?  
Proporciona un booleano inicial seguido de una breve explicación:

${modeloGojsString}`;

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userPrompt,

    });

    const textoRespuesta = response.text.trim();

    // Devuelve tal cual la respuesta de la IA
    return res.status(200).json({
      resultado: textoRespuesta
    });

  } catch (error) {
    console.error('Error al validar normalización con Gemini:', error);
    return res.status(500).json({
      mensaje: 'Error interno en la validación de Gemini.',
      detalle: error.message
    });
  }
};


module.exports = { obtenerRespuestaGemini, validarNormalizacionGemini };