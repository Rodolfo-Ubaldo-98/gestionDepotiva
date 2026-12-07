// Catálogos geográficos (solo lectura)
const db = require('../db');

const estados = async () =>
  (await db.query('SELECT id_estado AS id, nombre FROM estado ORDER BY nombre')).rows;

const municipios = async idEstado =>
  (await db.query('SELECT id_municipio AS id, nombre FROM municipio WHERE id_estado = $1 ORDER BY nombre', [idEstado])).rows;

const localidades = async idMunicipio =>
  (await db.query('SELECT id_localidad AS id, nombre FROM localidad WHERE id_municipio = $1 ORDER BY nombre', [idMunicipio])).rows;

module.exports = { estados, municipios, localidades };
