// Identificación facial: el backend solo compara descriptores (el reconocimiento en vivo es del navegador)
const db = require('../db');
const config = require('../config');
const { ok, fallo } = require('../utils/resultado');
const { TAM_DESCRIPTOR, NOMBRE_ROL } = require('../constantes');

async function identificar(descriptor) {
  if (!Array.isArray(descriptor) || descriptor.length !== TAM_DESCRIPTOR || !descriptor.every(n => typeof n === 'number' && Number.isFinite(n)))
    return fallo(`El descriptor debe ser un arreglo de ${TAM_DESCRIPTOR} números.`);

  const { rows } = await db.query(
    `SELECT r.descriptor, p.id_persona, p.nombre, p.id_rol
     FROM persona_rostro r JOIN persona p ON p.id_persona = r.id_persona
     WHERE p.estatus = 'Activo'`);

  let mejor = null;
  for (const fila of rows) {
    let suma = 0;
    for (let i = 0; i < TAM_DESCRIPTOR; i++) {
      const d = fila.descriptor.readFloatLE(i * 4) - descriptor[i];
      suma += d * d;
    }
    const distancia = Math.sqrt(suma);
    if (!mejor || distancia < mejor.distancia) mejor = { fila, distancia };
  }

  if (!mejor || mejor.distancia > config.umbralRostro) return ok({ coincide: false });
  return ok({
    coincide: true,
    distancia: Number(mejor.distancia.toFixed(4)),
    persona: { idPersona: mejor.fila.id_persona, nombre: mejor.fila.nombre, rol: NOMBRE_ROL[mejor.fila.id_rol] }
  });
}

module.exports = { identificar };
