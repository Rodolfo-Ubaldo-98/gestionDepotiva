// Configuración central: todo valor sensible viene de variables de entorno
require('dotenv').config();

const env = process.env;

module.exports = {
  port: Number(env.PORT) || 3000,
  produccion: env.NODE_ENV === 'production',
  databaseUrl: env.DATABASE_URL,
  jwtSecret: env.JWT_SECRET,
  jwtHoras: 8,                       // Vigencia del token
  googleClientId: env.GOOGLE_CLIENT_ID,
  frontendUrl: env.FRONTEND_URL,
  setupKey: env.SETUP_KEY,
  brevoApiKey: env.BREVO_API_KEY,
  correoRemitente: env.CORREO_REMITENTE,

  // Seguridad de contraseñas y bloqueo
  pbkdf2Iteraciones: 100000,
  maxIntentosFallidos: 5,
  minutosBloqueo: 15,

  // Lockers
  totalLockers: 1008,
  totalHombres: 530,                 // POR DEFINIR: distribución provisional (1-530 H, 531-1008 M)
  maxLockersPorUsuario: 3,           // POR DEFINIR: máximo de lockers por usuario

  // Reconocimiento facial (el backend solo guarda y compara descriptores)
  umbralRostro: 0.5
};
