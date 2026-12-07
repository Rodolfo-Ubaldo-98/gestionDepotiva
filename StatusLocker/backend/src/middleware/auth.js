// Autenticación JWT y autorización por rol
const token = require('../utils/token');
const repo = require('../repos/personaRepo');
const { wrap } = require('../utils/http');
const { NOMBRE_ROL } = require('../constantes');

// Valida el token y que la persona siga Activa (una desactivación surte efecto de inmediato)
const autenticar = wrap(async (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ error: 'No autenticado' });
  let payload;
  try { payload = token.verificar(h.slice(7)); } catch { return res.status(401).json({ error: 'Sesión inválida o expirada' }); }
  const p = await repo.porId(Number(payload.sub));
  if (!p || p.estatus !== 'Activo') return res.status(401).json({ error: 'Sesión inválida o expirada' });
  req.usuario = { id: p.id_persona, rol: NOMBRE_ROL[p.id_rol], nombre: p.nombre };
  next();
});

const requiereRol = (...roles) => (req, res, next) =>
  roles.includes(req.usuario.rol) ? next() : res.status(403).json({ error: 'No tienes permiso para esta acción' });

module.exports = { autenticar, requiereRol };
