const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const auth = require('../services/authService');
const repo = require('../repos/personaRepo');
const { autenticar } = require('../middleware/auth');
const { wrap, enviar } = require('../utils/http');
const { TIPOS_CUENTA, NOMBRE_ROL } = require('../constantes');

// Freno básico contra fuerza bruta y abuso del registro
const limiteLogin = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { errores: ['Demasiados intentos. Inténtalo más tarde.'] } });
const limiteRegistro = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { errores: ['Demasiados registros. Inténtalo más tarde.'] } });

const codigoLogin = r => (r.errores[0] === 'Credenciales inválidas' ? 401 : 403);

router.get('/tipos-cuenta', (req, res) => res.json(Object.keys(TIPOS_CUENTA)));

router.post('/registro/google', limiteRegistro, wrap(async (req, res) =>
  enviar(res, await auth.iniciarRegistroGoogle(req.body.credential), 200)));

router.post('/registro/codigo', limiteRegistro, wrap(async (req, res) =>
  enviar(res, await auth.enviarCodigoRegistro(req.body.correo), 200)));

router.post('/registro', limiteRegistro, wrap(async (req, res) =>
  enviar(res, await auth.registrar(req.body), 201)));

router.post('/login', limiteLogin, wrap(async (req, res) => {
  const r = await auth.login(req.body.correo, req.body.password);
  r.exito ? res.json(r.datos) : res.status(codigoLogin(r)).json({ errores: r.errores });
}));

router.post('/google', limiteLogin, wrap(async (req, res) => {
  const r = await auth.loginGoogle(req.body.credential);
  r.exito ? res.json(r.datos) : res.status(403).json({ errores: r.errores });
}));

router.get('/yo', autenticar, wrap(async (req, res) => {
  const p = await repo.porId(req.usuario.id);
  res.json({ ...p, rol: NOMBRE_ROL[p.id_rol] });
}));

module.exports = router;
