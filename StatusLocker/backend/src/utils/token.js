// JWT HS256 con vigencia de 8 horas
const jwt = require('jsonwebtoken');
const config = require('../config');
const { NOMBRE_ROL } = require('../constantes');

function firmar(persona) {
  return jwt.sign(
    { sub: String(persona.id_persona), rol: NOMBRE_ROL[persona.id_rol], nombre: persona.nombre },
    config.jwtSecret,
    { algorithm: 'HS256', expiresIn: `${config.jwtHoras}h` }
  );
}

function verificar(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}

module.exports = { firmar, verificar };
