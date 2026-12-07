const config = require('./config');
const app = require('./app');

// Falla pronto si falta configuración obligatoria
const faltan = ['databaseUrl', 'jwtSecret', 'frontendUrl'].filter(k => !config[k]);
if (faltan.length) {
  console.error('Faltan variables de entorno para:', faltan.join(', '));
  process.exit(1);
}
if (config.jwtSecret.length < 32) {
  console.error('JWT_SECRET debe tener al menos 32 caracteres.');
  process.exit(1);
}

app.listen(config.port, () => console.log(`API Status Locker en puerto ${config.port}`));
