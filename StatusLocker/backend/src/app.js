const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const db = require('./db');

const app = express();
app.set('trust proxy', 1); // Render está detrás de un proxy

app.use(helmet());
// Foto y descriptores en Base64 pueden pesar varios MB
app.use(express.json({ limit: '10mb' }));
const origenes = String(config.frontendUrl).split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
app.use(cors({ origin: origenes, credentials: false }));

// Comprobación de vida y de conexión a la base
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ ok: true, bd: 'conectada' });
  } catch {
    res.status(503).json({ ok: false, bd: 'sin conexión' });
  }
});

// Rutas por fase
app.use('/api/auth', require('./routes/auth'));
app.use('/api/catalogos', require('./routes/catalogos'));
app.use('/api/setup', require('./routes/setup'));
app.use('/api', require('./routes/admin'));
app.use('/api', require('./routes/lockers'));
// Fase 5: lockers, avisos, pagos y reportes

app.use((req, res) => res.status(404).json({ error: 'Recurso no encontrado' }));

// Manejo de errores: sin detalles internos hacia el cliente
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;
