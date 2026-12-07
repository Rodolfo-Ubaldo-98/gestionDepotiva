// Conexión a PostgreSQL con consultas parametrizadas
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  // Render exige SSL (también al conectar desde tu PC con la External URL)
  ssl: config.produccion || (config.databaseUrl || '').includes('render.com') ? { rejectUnauthorized: false } : false
});

module.exports = {
  query: (texto, params) => pool.query(texto, params),
  pool
};
