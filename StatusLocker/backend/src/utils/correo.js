// Envio de correo por la API HTTP de Brevo (sin dependencias extra)
const config = require('../config');

async function enviarCodigo(destino, codigo) {
  if (!config.brevoApiKey || !config.correoRemitente) throw new Error('Correo no configurado');
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': config.brevoApiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Status Locker', email: config.correoRemitente },
      to: [{ email: destino }],
      subject: 'Tu codigo de verificacion de Status Locker',
      htmlContent: `<p>Tu codigo de verificacion es:</p><h2 style="letter-spacing:4px">${codigo}</h2><p>Vence en 10 minutos. Si no lo solicitaste, ignora este mensaje.</p>`
    })
  });
  if (!r.ok) throw new Error('Brevo respondio ' + r.status);
}

module.exports = { enviarCodigo };
