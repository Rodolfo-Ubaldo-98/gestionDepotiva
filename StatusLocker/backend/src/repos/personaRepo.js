// Acceso a datos de personas (consultas parametrizadas). CURP y RFC nunca se seleccionan en listados.
const db = require('../db');

// Columnas seguras: sin foto, huella, hash, salt, CURP ni RFC
const COLUMNAS_PUBLICAS = `id_persona, nombre, id_estado, id_municipio, id_localidad, localidad_texto, municipio_texto, cp, telefono, correo,
  id_rol, activo, fecha_registro, estatus, ultimo_acceso, acepto_privacidad, fecha_aceptacion,
  id_aprobador, fecha_aprobacion, numero_empleado`;

const porCorreo = async correo =>
  (await db.query('SELECT * FROM persona WHERE correo = $1', [correo])).rows[0] || null;

const porGoogleSub = async sub =>
  (await db.query('SELECT * FROM persona WHERE google_sub = $1', [sub])).rows[0] || null;

const porId = async id =>
  (await db.query(`SELECT ${COLUMNAS_PUBLICAS} FROM persona WHERE id_persona = $1`, [id])).rows[0] || null;

const fotoDe = async id =>
  (await db.query('SELECT foto FROM persona WHERE id_persona = $1', [id])).rows[0]?.foto || null;

// Registro atómico: persona + 3 rostros
async function crearRegistro(p) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const r = await client.query(
      `INSERT INTO persona (nombre, id_estado, id_municipio, id_localidad, localidad_texto, municipio_texto, cp, telefono, correo, foto, id_rol,
         activo, estatus, password_hash, password_salt, acepto_privacidad, fecha_aceptacion, google_sub, totp_secret)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,FALSE,'Pendiente',$12,$13,TRUE,NOW(),$14,$15)
       RETURNING id_persona`,
      [p.nombre, p.idEstado, p.idMunicipio, p.idLocalidad, p.localidadTexto, p.municipioTexto, p.cp, p.telefono, p.correo, p.foto,
        p.idRol, p.hash, p.salt, p.googleSub, p.totpSecret]);
    const id = r.rows[0].id_persona;
    for (const d of p.descriptores)
      await client.query('INSERT INTO persona_rostro (id_persona, descriptor) VALUES ($1,$2)', [id, d]);
    await client.query('COMMIT');
    return id;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

// Suma un intento fallido; al llegar al máximo bloquea y reinicia el contador
const registrarFallo = (id, max, minutos) => db.query(
  `UPDATE persona SET
     intentos_fallidos = CASE WHEN intentos_fallidos + 1 >= $2 THEN 0 ELSE intentos_fallidos + 1 END,
     bloqueado_hasta   = CASE WHEN intentos_fallidos + 1 >= $2 THEN NOW() + make_interval(mins => $3) ELSE bloqueado_hasta END
   WHERE id_persona = $1`, [id, max, minutos]);

const registrarAcceso = id => db.query(
  'UPDATE persona SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_acceso = NOW() WHERE id_persona = $1', [id]);

const contarAdministradoresActivos = async () =>
  Number((await db.query(`SELECT COUNT(*) AS n FROM persona WHERE id_rol = 1 AND estatus = 'Activo'`)).rows[0].n);

const contarAdministradores = async () =>
  Number((await db.query('SELECT COUNT(*) AS n FROM persona WHERE id_rol = 1')).rows[0].n);

async function crearAdministrador(p) {
  const r = await db.query(
    `INSERT INTO persona (nombre, correo, id_rol, activo, estatus, password_hash, password_salt, acepto_privacidad, fecha_aceptacion)
     VALUES ($1,$2,1,TRUE,'Activo',$3,$4,TRUE,NOW()) RETURNING id_persona`,
    [p.nombre, p.correo, p.hash, p.salt]);
  return r.rows[0].id_persona;
}

const cambiarEstatus = (id, estatus, idAprobador) => db.query(
  `UPDATE persona SET estatus = $2::text, activo = ($2::text = 'Activo'), id_aprobador = $3, fecha_aprobacion = NOW()
   WHERE id_persona = $1`, [id, estatus, idAprobador]);

const cambiarRol = (id, idRol) => db.query('UPDATE persona SET id_rol = $2 WHERE id_persona = $1', [id, idRol]);

const vincularGoogle = (id, sub) => db.query('UPDATE persona SET google_sub = $2 WHERE id_persona = $1', [id, sub]);

// Listado paginado para el administrador: sin foto, huella, hash, CURP ni RFC
async function listar({ rol, estatus, buscar, pagina, tamano }) {
  const cond = [], params = [];
  if (rol) { params.push(rol); cond.push(`r.nombre_rol = $${params.length}`); }
  if (estatus) { params.push(estatus); cond.push(`p.estatus = $${params.length}`); }
  if (buscar) { params.push(`%${buscar}%`); cond.push(`(p.nombre ILIKE $${params.length} OR p.correo ILIKE $${params.length})`); }
  const where = cond.length ? 'WHERE ' + cond.join(' AND ') : '';
  const total = Number((await db.query(
    `SELECT COUNT(*) AS n FROM persona p JOIN rol r ON r.id_rol = p.id_rol ${where}`, params)).rows[0].n);
  params.push(tamano, (pagina - 1) * tamano);
  const { rows } = await db.query(
    `SELECT p.id_persona, p.nombre, p.correo, p.telefono, r.nombre_rol AS rol, p.estatus, p.activo,
            p.fecha_registro, p.ultimo_acceso
     FROM persona p JOIN rol r ON r.id_rol = p.id_rol ${where}
     ORDER BY p.fecha_registro DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return { total, rows };
}

const resumen = async () =>
  (await db.query(`SELECT r.nombre_rol AS rol, p.estatus, COUNT(*)::int AS total
                   FROM persona p JOIN rol r ON r.id_rol = p.id_rol GROUP BY r.nombre_rol, p.estatus
                   ORDER BY r.nombre_rol, p.estatus`)).rows;

module.exports = {
  porCorreo, porGoogleSub, porId, crearRegistro, registrarFallo, registrarAcceso,
  contarAdministradores, contarAdministradoresActivos, crearAdministrador, cambiarEstatus, cambiarRol,
  vincularGoogle, listar, resumen, fotoDe
};
