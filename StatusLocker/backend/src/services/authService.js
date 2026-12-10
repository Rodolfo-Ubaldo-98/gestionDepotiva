// Negocio de autenticación y registro
const repo = require('../repos/personaRepo');
const { OAuth2Client } = require('google-auth-library');
const password = require('../utils/password');
const token = require('../utils/token');
const config = require('../config');
const { ok, fallo } = require('../utils/resultado');
const C = require('../constantes');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { enviarCodigo } = require('../utils/correo');

const hashCodigo = (correo, codigo) =>
  crypto.createHmac('sha256', config.jwtSecret).update(correo + ':' + codigo).digest('hex');

function codigoCorreoValido(codigoToken, correo, codigo) {
  try {
    const t = jwt.verify(String(codigoToken || ''), config.jwtSecret, { algorithms: ['HS256'] });
    if (t.prop !== 'codigo-correo' || t.email !== correo) return false;
    const a = Buffer.from(t.h, 'hex'), b = Buffer.from(hashCodigo(correo, String(codigo || '').trim()), 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch { return false; }
}

// Paso 1 del registro normal: envia un codigo de 6 digitos al correo
async function enviarCodigoRegistro(correoIn) {
  const correo = String(correoIn || '').trim().toLowerCase();
  if (!EMAIL.test(correo) || correo.length > 150) return fallo('El correo no es valido.');
  if (await repo.porCorreo(correo)) return fallo('Ese correo ya esta registrado.');
  const codigo = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  try {
    await enviarCodigo(correo, codigo);
  } catch (err) {
    console.error('Error enviando correo:', err.message);
    return fallo('No se pudo enviar el codigo. Intentalo mas tarde.');
  }
  const codigoToken = jwt.sign({ prop: 'codigo-correo', email: correo, h: hashCodigo(correo, codigo) },
    config.jwtSecret, { algorithm: 'HS256', expiresIn: '10m' });
  return ok({ codigoToken });
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const entero = v => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);

// Foto en Base64 (con o sin prefijo data:) -> Buffer validado por tamaño y firma de imagen
function procesarFoto(b64) {
  if (typeof b64 !== 'string' || !b64) return { error: 'La foto es obligatoria.' };
  const buf = Buffer.from(b64.replace(/^data:image\/(jpeg|png);base64,/, ''), 'base64');
  if (!buf.length) return { error: 'La foto no es válida.' };
  if (buf.length > C.MAX_FOTO_BYTES) return { error: 'La foto excede 2 MB.' };
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  return jpg || png ? { buf } : { error: 'La foto debe ser JPG o PNG.' };
}

// Arreglo de 128 números -> Buffer de 512 bytes (float32 little-endian)
function procesarDescriptor(arr) {
  if (!Array.isArray(arr) || arr.length !== C.TAM_DESCRIPTOR || !arr.every(n => typeof n === 'number' && Number.isFinite(n))) return null;
  const buf = Buffer.alloc(C.TAM_DESCRIPTOR * 4);
  arr.forEach((n, i) => buf.writeFloatLE(n, i * 4));
  return buf;
}

// Registro público: solo Usuario o Empleado, siempre Pendiente
async function registrar(d = {}) {
  const e = [];
  let pre = null;
  const correo = String(d.correo || '').trim().toLowerCase();
  if (d.registroToken) {
    try {
      pre = jwt.verify(String(d.registroToken), config.jwtSecret, { algorithms: ['HS256'] });
      if (pre.prop !== 'registro-google' || String(pre.email).toLowerCase() !== correo) pre = null;
    } catch { pre = null; }
    if (!pre) e.push('La verificacion de Google no es valida o expiro.');
  } else if (!codigoCorreoValido(d.codigoToken, correo, d.codigo)) {
    e.push('El codigo enviado al correo no es valido o expiro.');
  }
  const nombre = String(d.nombre || (pre && pre.nombre) || '').trim();
  const telefono = String(d.telefono || '').trim();
  const cp = String(d.cp || '').trim();
  const idRol = C.TIPOS_CUENTA[d.tipoCuenta || (pre ? 'Usuario' : '')];

  if (!nombre || nombre.length > 100) e.push('El nombre es obligatorio (máximo 100 caracteres).');
  if (!EMAIL.test(correo) || correo.length > 150) e.push('El correo no es válido.');
  if ((!pre || telefono) && !/^\d{10,15}$/.test(telefono)) e.push('El teléfono debe tener entre 10 y 15 dígitos.');
  if ((!pre || cp) && !/^\d{5}$/.test(cp)) e.push('El código postal debe tener 5 dígitos.');
  // POR DEFINIR: ubicación obligatoria cuando los catálogos estén cargados
  const idEstado = entero(d.idEstado), idMunicipio = null, idLocalidad = null;
  const municipioTexto = String(d.municipio || '').trim().slice(0, 100) || null;
  const localidadTexto = String(d.localidad || '').trim().slice(0, 100) || null;
  if (!idRol) e.push('El tipo de cuenta debe ser Usuario o Empleado.');
  const msgPass = pre ? null : password.validarFortaleza(d.password);
  if (msgPass) e.push(msgPass);
  if (d.aceptoPrivacidad !== true) e.push('Debes aceptar el aviso de privacidad y el consentimiento biométrico.');

  const foto = procesarFoto(d.foto);
  if (foto.error) e.push(foto.error);
  const descriptores = Array.isArray(d.descriptores) ? d.descriptores.map(procesarDescriptor) : [];
  if (descriptores.length !== C.MUESTRAS_FACIALES || descriptores.some(x => !x))
    e.push(`Se requieren exactamente ${C.MUESTRAS_FACIALES} muestras faciales válidas.`);
  if (e.length) return fallo(e);

  if (await repo.porCorreo(correo)) return fallo('Ese correo ya está registrado.');

  const { hash, salt } = await password.hashear(pre ? crypto.randomBytes(24).toString('base64') + 'Aa1!' : d.password);
  try {
    const id = await repo.crearRegistro({ nombre, correo, telefono, cp, idEstado, idMunicipio, idLocalidad, localidadTexto, municipioTexto,
      googleSub: pre ? pre.sub : null, totpSecret: null,
      foto: foto.buf, idRol, hash, salt, descriptores });
    return ok({ idPersona: id, estatus: 'Pendiente' });
  } catch (err) {
    if (err.code === '23505') return fallo('Ese correo ya está registrado.');
    if (err.code === '23503') return fallo('Estado, municipio o localidad no válidos.');
    throw err;
  }
}

const MENSAJE_GENERICO = 'Credenciales inválidas';

async function login(correo, pass) {
  const p = await repo.porCorreo(String(correo || '').trim().toLowerCase());
  if (!p) return fallo(MENSAJE_GENERICO);
  if (p.bloqueado_hasta && new Date(p.bloqueado_hasta) > new Date()) return fallo(MENSAJE_GENERICO);

  const valida = typeof pass === 'string' && await password.verificar(pass, p.password_hash, p.password_salt);
  if (!valida) {
    await repo.registrarFallo(p.id_persona, config.maxIntentosFallidos, config.minutosBloqueo);
    return fallo(MENSAJE_GENERICO);
  }
  await repo.registrarAcceso(p.id_persona);
  return abrirSesion(p);
}

// Solo tras validar la identidad se informa el estatus; si es Activo se emite el token
function abrirSesion(p) {
  if (p.estatus === 'Pendiente') return fallo('Tu cuenta está pendiente de aprobación.');
  if (p.estatus === 'Rechazado') return fallo('Tu registro fue rechazado.');
  if (p.estatus === 'Inactivo') return fallo('Tu cuenta está inactiva.');
  return ok({ token: token.firmar(p), rol: C.NOMBRE_ROL[p.id_rol], nombre: p.nombre });
}

// Login con Google: el ID token se valida en el servidor (firma, audiencia y vigencia).
// Solo entra quien ya tiene cuenta registrada; se vincula por correo verificado la primera vez.
const clienteGoogle = config.googleClientId ? new OAuth2Client(config.googleClientId) : null;

async function loginGoogle(credential) {
  if (!clienteGoogle) return fallo('El inicio de sesión con Google no está configurado.');
  let datos;
  try {
    const t = await clienteGoogle.verifyIdToken({ idToken: String(credential || ''), audience: config.googleClientId });
    datos = t.getPayload();
  } catch {
    return fallo('No se pudo validar la cuenta de Google.');
  }
  if (!datos.email || !datos.email_verified) return fallo('Tu correo de Google no está verificado.');

  let p = await repo.porGoogleSub(datos.sub);
  if (!p) {
    p = await repo.porCorreo(datos.email.toLowerCase());
    if (!p) return fallo('No existe una cuenta con ese correo. Regístrate primero.');
    await repo.vincularGoogle(p.id_persona, datos.sub);
  }
  if (p.bloqueado_hasta && new Date(p.bloqueado_hasta) > new Date()) return fallo('Cuenta bloqueada temporalmente. Inténtalo más tarde.');
  await repo.registrarAcceso(p.id_persona);
  return abrirSesion(p);
}

// Primer administrador: solo si no existe ninguno (la restricción de acceso se aplica en el endpoint)
async function crearPrimerAdmin(d = {}) {
  const nombre = String(d.nombre || '').trim();
  const correo = String(d.correo || '').trim().toLowerCase();
  const e = [];
  if (!nombre) e.push('El nombre es obligatorio.');
  if (!EMAIL.test(correo)) e.push('El correo no es válido.');
  const msgPass = password.validarFortaleza(d.password);
  if (msgPass) e.push(msgPass);
  if (e.length) return fallo(e);
  if (await repo.contarAdministradores() > 0) return fallo('Ya existe un administrador.');
  const { hash, salt } = await password.hashear(d.password);
  return ok({ idPersona: await repo.crearAdministrador({ nombre, correo, hash, salt }) });
}

// Paso 1 del registro: valida la cuenta de Google y entrega un secreto TOTP para Google Authenticator
async function iniciarRegistroGoogle(credential) {
  if (!clienteGoogle) return fallo('El inicio de sesion con Google no esta configurado.');
  let datos;
  try {
    const t = await clienteGoogle.verifyIdToken({ idToken: String(credential || ''), audience: config.googleClientId });
    datos = t.getPayload();
  } catch {
    return fallo('No se pudo validar la cuenta de Google.');
  }
  if (!datos.email || !datos.email_verified) return fallo('Tu correo de Google no esta verificado.');
  const correo = datos.email.toLowerCase();
  if (await repo.porCorreo(correo) || await repo.porGoogleSub(datos.sub)) return fallo('Ese correo ya esta registrado.');
  const registroToken = jwt.sign({ prop: 'registro-google', sub: datos.sub, email: correo, nombre: datos.name || '' },
    config.jwtSecret, { algorithm: 'HS256', expiresIn: '30m' });
  return ok({ registroToken, correo, nombre: datos.name || '' });
}

module.exports = { registrar, login, loginGoogle, crearPrimerAdmin, iniciarRegistroGoogle, enviarCodigoRegistro };
