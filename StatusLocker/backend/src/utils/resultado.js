// Resultado de una operación: errores de validación en español, sin lanzar excepciones
const ok = (datos = null) => ({ exito: true, errores: [], datos });
const fallo = (...errores) => ({ exito: false, errores: errores.flat(), datos: null });

module.exports = { ok, fallo };
