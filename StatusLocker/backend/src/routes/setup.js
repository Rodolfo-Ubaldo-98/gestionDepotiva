// Primer administrador: solo con la clave de configuración y si no existe ningún administrador
const router = require('express').Router();
const crypto = require('crypto');
const config = require('../config');
const auth = require('../services/authService');
const { wrap, enviar } = require('../utils/http');

function claveValida(recibida) {
  if (!config.setupKey || typeof recibida !== 'string') return false;
  const a = Buffer.from(recibida), b = Buffer.from(config.setupKey);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

router.post('/admin', wrap(async (req, res) => {
  if (!claveValida(req.headers['x-setup-key'])) return res.status(403).json({ error: 'No autorizado' });
  enviar(res, await auth.crearPrimerAdmin(req.body), 201);
}));

module.exports = router;
