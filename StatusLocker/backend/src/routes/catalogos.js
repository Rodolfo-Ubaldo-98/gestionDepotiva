const router = require('express').Router();
const cat = require('../repos/catalogoRepo');
const { wrap, entero } = require('../utils/http');

router.get('/estados', wrap(async (req, res) => res.json(await cat.estados())));

router.get('/municipios', wrap(async (req, res) => {
  const id = entero(req.query.idEstado);
  if (!id) return res.status(400).json({ errores: ['idEstado es obligatorio.'] });
  res.json(await cat.municipios(id));
}));

router.get('/localidades', wrap(async (req, res) => {
  const id = entero(req.query.idMunicipio);
  if (!id) return res.status(400).json({ errores: ['idMunicipio es obligatorio.'] });
  res.json(await cat.localidades(id));
}));

module.exports = router;
