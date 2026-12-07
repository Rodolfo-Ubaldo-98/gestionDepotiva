// Acceso a datos de lockers; las operaciones que cambian estado son transaccionales
const db = require('../db');

const COLS = `l.numero, l.seccion, l.estado, a.id_asignacion, a.id_persona, a.nombre_ocupante, a.numero_accion,
  a.nombre_propietario, a.propietario_activo, a.recibo,
  to_char(a.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio, to_char(a.fecha_fin, 'YYYY-MM-DD') AS fecha_fin`;
const FROM = 'FROM locker l LEFT JOIN locker_asignacion a ON a.id_locker = l.id_locker AND a.activa';

const todos = async () => (await db.query(`SELECT ${COLS} ${FROM} ORDER BY l.numero`)).rows;

const porNumero = async n =>
  (await db.query(`SELECT ${COLS} ${FROM} WHERE l.numero = $1`, [n])).rows[0] || null;

const conteo = async () =>
  (await db.query('SELECT seccion, estado, COUNT(*)::int AS total FROM locker GROUP BY seccion, estado')).rows;

// Usuario renta un locker Disponible: UPDATE condicional + asignación + aviso, en una transacción
async function registrarRenta(d) {
  const c = await db.pool.connect();
  try {
    await c.query('BEGIN');
    const n = Number((await c.query(
      `SELECT COUNT(*) AS n FROM locker_asignacion WHERE id_persona = $1 AND activa AND estado = 'Rentado'`, [d.idPersona])).rows[0].n);
    if (n >= d.max) { await c.query('ROLLBACK'); return { error: `Alcanzaste el máximo de ${d.max} lockers.` }; }

    // Solo uno de dos usuarios simultáneos logra el UPDATE
    const u = await c.query(
      `UPDATE locker SET estado = 'Rentado' WHERE numero = $1 AND estado = 'Disponible' RETURNING id_locker`, [d.numero]);
    if (!u.rowCount) { await c.query('ROLLBACK'); return { error: 'El locker no existe o ya no está disponible.' }; }
    const idLocker = u.rows[0].id_locker;

    await c.query(
      `INSERT INTO locker_asignacion (id_locker, estado, id_persona, nombre_ocupante, fecha_inicio, fecha_fin, activa, id_registrado_por)
       VALUES ($1, 'Rentado', $2, $3, $4, $5, TRUE, $2)`,
      [idLocker, d.idPersona, d.nombre, d.fechaInicio, d.fechaFin]);
    await c.query('INSERT INTO aviso (id_locker, id_persona_origen, mensaje) VALUES ($1, $2, $3)',
      [idLocker, d.idPersona, `${d.nombre} registró el locker ${d.numero} (Rentado).`]);
    await c.query('COMMIT');
    return { ok: true };
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

// Dueño/Administrador cambia estado: cierra la asignación anterior y abre la nueva (si aplica)
async function cambiarEstado(d) {
  const c = await db.pool.connect();
  try {
    await c.query('BEGIN');
    const l = (await c.query('SELECT id_locker FROM locker WHERE numero = $1 FOR UPDATE', [d.numero])).rows[0];
    if (!l) { await c.query('ROLLBACK'); return { error: 'El locker no existe.' }; }
    await c.query('UPDATE locker_asignacion SET activa = FALSE WHERE id_locker = $1 AND activa', [l.id_locker]);
    if (d.campos) {
      const a = d.campos;
      await c.query(
        `INSERT INTO locker_asignacion (id_locker, estado, id_persona, nombre_ocupante, numero_accion, nombre_propietario,
           propietario_activo, fecha_inicio, fecha_fin, recibo, activa, id_registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE,$11)`,
        [l.id_locker, d.estado, a.idPersona, a.nombreOcupante, a.numeroAccion, a.nombrePropietario,
         a.propietarioActivo, a.fechaInicio, a.fechaFin, a.recibo, d.idRegistrador]);
    }
    await c.query('UPDATE locker SET estado = $2 WHERE id_locker = $1', [l.id_locker, d.estado]);
    await c.query('COMMIT');
    return { ok: true };
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

module.exports = { todos, porNumero, conteo, registrarRenta, cambiarEstado };
