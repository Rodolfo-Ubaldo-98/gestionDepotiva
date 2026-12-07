// Negocio de administración de usuarios: aprobación, estatus y rol
const repo = require('../repos/personaRepo');
const { ok, fallo } = require('../utils/resultado');
const C = require('../constantes');

// Cambios de estatus permitidos: aprobar/rechazar desde Pendiente, desactivar desde Activo, reactivar desde Inactivo
const TRANSICIONES = {
  Activo: ['Pendiente', 'Inactivo'],
  Rechazado: ['Pendiente'],
  Inactivo: ['Activo']
};

async function cambiarEstatus(idAdmin, idObjetivo, nuevo) {
  if (!TRANSICIONES[nuevo]) return fallo('Estatus no válido. Usa Activo, Rechazado o Inactivo.');
  const p = await repo.porId(idObjetivo);
  if (!p) return fallo('Usuario no encontrado.');
  if (!TRANSICIONES[nuevo].includes(p.estatus)) return fallo(`No se puede pasar de ${p.estatus} a ${nuevo}.`);

  if (nuevo === 'Inactivo') {
    if (p.id_persona === idAdmin) return fallo('No puedes desactivarte a ti mismo.');
    if (p.id_rol === C.ROL.ADMINISTRADOR && await repo.contarAdministradoresActivos() <= 1)
      return fallo('No se puede desactivar al último administrador.');
  }
  await repo.cambiarEstatus(p.id_persona, nuevo, idAdmin);
  return ok({ idPersona: p.id_persona, estatus: nuevo });
}

// Solo entre Usuario, Empleado y Dueño/Concesionario, y solo para usuarios activos
async function cambiarRol(idObjetivo, nombreRol) {
  const idRol = { 'Usuario': C.ROL.USUARIO, 'Empleado': C.ROL.EMPLEADO, 'Dueño/Concesionario': C.ROL.DUENO }[nombreRol];
  if (!idRol) return fallo('Rol no válido. Usa Usuario, Empleado o Dueño/Concesionario.');
  const p = await repo.porId(idObjetivo);
  if (!p) return fallo('Usuario no encontrado.');
  if (p.id_rol === C.ROL.ADMINISTRADOR) return fallo('No se puede cambiar el rol de un administrador.');
  if (p.estatus !== 'Activo') return fallo('Solo se puede cambiar el rol de usuarios activos.');
  await repo.cambiarRol(p.id_persona, idRol);
  return ok({ idPersona: p.id_persona, rol: nombreRol });
}

module.exports = { cambiarEstatus, cambiarRol };
