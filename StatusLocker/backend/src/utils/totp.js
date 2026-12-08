// TOTP (RFC 6238) compatible con Google Authenticator: SHA-1, 6 digitos, 30 s
const crypto = require('crypto');

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Codificar(buf) {
  let bits = 0, valor = 0, salida = '';
  for (const b of buf) {
    valor = (valor << 8) | b; bits += 8;
    while (bits >= 5) { salida += ALFABETO[(valor >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) salida += ALFABETO[(valor << (5 - bits)) & 31];
  return salida;
}

function base32Decodificar(txt) {
  let bits = 0, valor = 0;
  const salida = [];
  for (const c of String(txt).toUpperCase().replace(/=+$/, '')) {
    const i = ALFABETO.indexOf(c);
    if (i < 0) continue;
    valor = (valor << 5) | i; bits += 5;
    if (bits >= 8) { salida.push((valor >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(salida);
}

const generarSecreto = () => base32Codificar(crypto.randomBytes(20));

function codigo(secreto, contador) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(contador));
  const h = crypto.createHmac('sha1', base32Decodificar(secreto)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1000000).padStart(6, '0');
}

// Acepta el codigo actual y el anterior/siguiente (desfase de reloj)
function verificar(secreto, entrada) {
  const c = String(entrada || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(c) || !secreto) return false;
  const t = Math.floor(Date.now() / 30000);
  let ok = false;
  for (let d = -1; d <= 1; d++) {
    const esperado = Buffer.from(codigo(secreto, t + d));
    if (crypto.timingSafeEqual(esperado, Buffer.from(c))) ok = true;
  }
  return ok;
}

const uri = (secreto, correo) =>
  `otpauth://totp/${encodeURIComponent('Status Locker:' + correo)}?secret=${secreto}&issuer=${encodeURIComponent('Status Locker')}&digits=6&period=30`;

module.exports = { generarSecreto, verificar, uri };
