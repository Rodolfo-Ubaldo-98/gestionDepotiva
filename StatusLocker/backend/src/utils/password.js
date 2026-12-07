// Contraseñas: PBKDF2 (SHA-256), salt de 16 bytes, comparación en tiempo constante
const crypto = require('crypto');
const config = require('../config');

const LONGITUD_HASH = 32;

// Mínimo 8 caracteres con letras y números. Devuelve mensaje de error o null
function validarFortaleza(password) {
  if (typeof password !== 'string' || password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'La contraseña debe incluir letras y números.';
  return null;
}

function derivar(password, salt) {
  return new Promise((resolve, reject) =>
    crypto.pbkdf2(password, salt, config.pbkdf2Iteraciones, LONGITUD_HASH, 'sha256', (e, k) => (e ? reject(e) : resolve(k))));
}

async function hashear(password) {
  const salt = crypto.randomBytes(16);
  return { hash: await derivar(password, salt), salt };
}

async function verificar(password, hash, salt) {
  const calculado = await derivar(password, salt);
  return calculado.length === hash.length && crypto.timingSafeEqual(calculado, hash);
}

module.exports = { validarFortaleza, hashear, verificar };
