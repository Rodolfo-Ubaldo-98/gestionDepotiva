// Conexión a PostgreSQL con consultas parametrizadas
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  // Render exige SSL en conexiones externas
  ssl: config.produccion ? { rejectUnauthorized: false } : false
});

module.exports = {
  query: (texto, params) => pool.query(texto, params),
  pool
};
