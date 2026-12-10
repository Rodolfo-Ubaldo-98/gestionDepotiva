// Solo Administrador
const router = require('express').Router();
const repo = require('../repos/personaRepo');
const admin = require('../services/adminService');
const rostro = require('../services/rostroService');
const { autenticar, requiereRol } = require('../middleware/auth');
const { wrap, enviar, entero } = require('../utils/http');
const { NOMBRE_ROL, ESTATUS } = require('../constantes');

router.use(['/admin', '/rostro'], autenticar, requiereRol('Administrador'));

router.get('/admin/resumen', wrap(async (req, res) => res.json(await repo.resumen())));

router.get('/admin/usuarios', wrap(async (req, res) => {
  const { rol, estatus, buscar } = req.query;
  if (rol && !Object.values(NOMBRE_ROL).includes(rol)) return res.status(400).json({ errores: ['Rol no válido.'] });
  if (estatus && !ESTATUS.includes(estatus)) return res.status(400).json({ errores: ['Estatus no válido.'] });
  const pagina = entero(req.query.pagina) || 1;
  const tamano = Math.min(entero(req.query.tamano) || 20, 100);
  const { total, rows } = await repo.listar({ rol, estatus, buscar: buscar ? String(buscar).slice(0, 100) : '', pagina, tamano });
  res.json({ total, pagina, tamano, usuarios: rows });
}));

router.get('/admin/usuarios/:id/foto', wrap(async (req, res) => {
  const id = entero(req.params.id);
  const foto = id && await repo.fotoDe(id);
  if (!foto) return res.status(404).json({ error: 'Sin foto' });
  const png = foto[0] === 0x89 && foto[1] === 0x50;
  res.set('Content-Type', png ? 'image/png' : 'image/jpeg').set('Cache-Control', 'private, max-age=300').send(foto);
}));

router.get('/admin/usuarios/:id', wrap(async (req, res) => {
  const id = entero(req.params.id);
  const p = id && await repo.porId(id);
  if (!p) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json({ ...p, rol: NOMBRE_ROL[p.id_rol] });
}));

router.put('/admin/usuarios/:id/estatus', wrap(async (req, res) => {
  const id = entero(req.params.id);
  if (!id) return res.status(400).json({ errores: ['Id no válido.'] });
  enviar(res, await admin.cambiarEstatus(req.usuario.id, id, req.body.estatus));
}));

router.put('/admin/usuarios/:id/rol', wrap(async (req, res) => {
  const id = entero(req.params.id);
  if (!id) return res.status(400).json({ errores: ['Id no válido.'] });
  enviar(res, await admin.cambiarRol(id, req.body.rol));
}));

router.post('/rostro/identificar', wrap(async (req, res) =>
  enviar(res, await rostro.identificar(req.body.descriptor))));

module.exports = router;
