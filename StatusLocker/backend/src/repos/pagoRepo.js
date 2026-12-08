// Pagos de renta y avisos
const db = require('../db');

async function registrarPago(d) {
  const c = await db.pool.connect();
  try {
    await c.query('BEGIN');
    const l = (await c.query(
      `SELECT l.id_locker, l.estado, a.id_asignacion, a.id_persona
       FROM locker l LEFT JOIN locker_asignacion a ON a.id_locker = l.id_locker AND a.activa
       WHERE l.numero = $1 FOR UPDATE OF l`, [d.numero])).rows[0];
    if (!l) { await c.query('ROLLBACK'); return { error: 'El locker no existe.' }; }
    if (l.estado !== 'Rentado' || !l.id_asignacion) { await c.query('ROLLBACK'); return { error: 'Solo se registran pagos en lockers Rentados.' }; }
    if (d.soloPersona && l.id_persona !== d.soloPersona) { await c.query('ROLLBACK'); return { error: 'Solo puedes registrar pagos de tus propios lockers.' }; }
    const t = (await c.query('SELECT id_tarifa FROM tarifa_renta WHERE monto = $1', [d.costo])).rows[0];
    if (!t) { await c.query('ROLLBACK'); return { error: 'La tarifa no existe.' }; }

    const p = await c.query(
      `INSERT INTO pago (id_locker, id_asignacion, id_persona, costo_anual, metodo, fecha_inicio, monto_calculado, anio)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id_pago`,
      [l.id_locker, l.id_asignacion, l.id_persona, d.costo, d.metodo, d.fechaInicio, d.monto, d.anio]);
    const recibo = `R-${d.anio}-${String(p.rows[0].id_pago).padStart(6, '0')}`;
    await c.query('UPDATE pago SET recibo = $2 WHERE id_pago = $1', [p.rows[0].id_pago, recibo]);
    await c.query('UPDATE locker_asignacion SET recibo = $2 WHERE id_asignacion = $1', [l.id_asignacion, recibo]);
    await c.query('UPDATE locker SET id_tarifa = $2 WHERE id_locker = $1', [l.id_locker, t.id_tarifa]);
    await c.query('COMMIT');
    return { ok: true, pago: { idPago: p.rows[0].id_pago, recibo, monto: d.monto, anio: d.anio } };
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

const pagosDeLocker = async numero => (await db.query(
  `SELECT p.id_pago, p.costo_anual::float AS costo_anual, p.metodo, to_char(p.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
          p.monto_calculado::float AS monto, p.fecha_pago, p.anio, p.recibo, per.nombre AS persona
   FROM pago p JOIN locker l ON l.id_locker = p.id_locker LEFT JOIN persona per ON per.id_persona = p.id_persona
   WHERE l.numero = $1 ORDER BY p.fecha_pago DESC`, [numero])).rows;

const avisos = async soloNoLeidos => (await db.query(
  `SELECT a.id_aviso, l.numero AS locker, per.nombre AS origen, a.mensaje, a.leido, a.fecha_creacion
   FROM aviso a LEFT JOIN locker l ON l.id_locker = a.id_locker LEFT JOIN persona per ON per.id_persona = a.id_persona_origen
   ${soloNoLeidos ? 'WHERE a.leido = FALSE' : ''} ORDER BY a.fecha_creacion DESC LIMIT 200`)).rows;

const marcarLeido = async id =>
  (await db.query('UPDATE aviso SET leido = TRUE WHERE id_aviso = $1', [id])).rowCount;

const ingresosPorSeccion = async anio => (await db.query(
  `SELECT l.seccion, COALESCE(SUM(p.monto_calculado), 0)::float AS total, COUNT(*)::int AS pagos
   FROM pago p JOIN locker l ON l.id_locker = p.id_locker WHERE p.anio = $1 GROUP BY l.seccion`, [anio])).rows;

const pagosDePersona = async idPersona => (await db.query(
  `SELECT p.id_pago, l.numero AS locker, p.metodo, p.monto_calculado::float AS monto, p.fecha_pago, p.anio, p.recibo
   FROM pago p JOIN locker l ON l.id_locker = p.id_locker
   WHERE p.id_persona = $1 ORDER BY p.fecha_pago DESC`, [idPersona])).rows;

module.exports = { registrarPago, pagosDeLocker, pagosDePersona, avisos, marcarLeido, ingresosPorSeccion };
