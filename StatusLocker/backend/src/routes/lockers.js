// Rutas de lockers, pagos, avisos y reportes
const router = require('express').Router();
const lockers = require('../repos/lockerRepo');
const pagos = require('../repos/pagoRepo');
const personas = require('../repos/personaRepo');
const config = require('../config');
const { autenticar, requiereRol } = require('../middleware/auth');
const { wrap, entero } = require('../utils/http');
const { COSTOS_VALIDOS, METODOS, esFechaValida, calcularMonto } = require('../utils/renta');

const ADMIN = 'Administrador';
const DUENO = 'Due\u00f1o/Concesionario';
const ESTADOS = ['Propietario', 'Rentado', 'Prestado', 'Empleados', 'Disponible', 'NoIdentificado'];
const gestores = requiereRol(ADMIN, DUENO);
const err = (res, ...m) => res.status(400).json({ errores: m });
const texto = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

router.use(['/lockers', '/avisos', '/reportes'], autenticar);

// Mapa de lockers; el cliente ve solo estado (sin datos de ocupantes)
router.get('/lockers', wrap(async (req, res) => {
  const filas = await lockers.todos();
  if (req.usuario.rol === ADMIN || req.usuario.rol === DUENO) return res.json(filas);
  res.json(filas.map(f => ({
    numero: f.numero, seccion: f.seccion, estado: f.estado,
    mio: f.id_persona === req.usuario.id && f.estado === 'Rentado'
  })));
}));

router.get('/lockers/resumen', wrap(async (req, res) => res.json(await lockers.conteo())));

// El Usuario consulta solo sus propios pagos
router.get('/lockers/mis-pagos', requiereRol('Usuario'), wrap(async (req, res) =>
  res.json(await pagos.pagosDePersona(req.usuario.id))));

// Cliente (Usuario) renta un locker Disponible
router.post('/lockers/:numero/rentar', requiereRol('Usuario'), wrap(async (req, res) => {
  const numero = entero(req.params.numero);
  const { fechaInicio, fechaFin } = req.body;
  if (!numero) return err(res, 'N\u00famero de locker no v\u00e1lido.');
  if (!esFechaValida(fechaInicio) || !esFechaValida(fechaFin) || fechaFin < fechaInicio)
    return err(res, 'Fechas no v\u00e1lidas.');
  const r = await lockers.registrarRenta({
    numero, idPersona: req.usuario.id, nombre: req.usuario.nombre,
    fechaInicio, fechaFin, max: config.maxLockersPorUsuario
  });
  r.error ? err(res, r.error) : res.status(201).json({ ok: true });
}));

// Administrador/Due\u00f1o cambian estado y datos del locker
router.put('/lockers/:numero/estado', gestores, wrap(async (req, res) => {
  const numero = entero(req.params.numero);
  const { estado } = req.body;
  if (!numero) return err(res, 'N\u00famero de locker no v\u00e1lido.');
  if (!ESTADOS.includes(estado)) return err(res, 'Estado no v\u00e1lido.');

  let campos = null;
  if (estado !== 'Disponible') {
    campos = { idPersona: null, nombreOcupante: null, numeroAccion: null, nombrePropietario: null,
               propietarioActivo: null, fechaInicio: null, fechaFin: null, recibo: null };
    if (estado === 'Propietario') {
      campos.numeroAccion = texto(req.body.numeroAccion, 30);
      campos.nombrePropietario = texto(req.body.nombrePropietario, 150);
      if (!campos.numeroAccion || !campos.nombrePropietario) return err(res, 'N\u00famero de acci\u00f3n y propietario son obligatorios.');
      campos.propietarioActivo = req.body.propietarioActivo === true;
    } else if (estado === 'Rentado' || estado === 'Prestado' || estado === 'Empleados') {
      campos.nombreOcupante = texto(req.body.nombreOcupante, 150);
      if (!campos.nombreOcupante) return err(res, 'El nombre del ocupante es obligatorio.');
      if (estado === 'Rentado') {
        const { fechaInicio, fechaFin } = req.body;
        if (!esFechaValida(fechaInicio) || !esFechaValida(fechaFin) || fechaFin < fechaInicio) return err(res, 'Fechas no v\u00e1lidas.');
        campos.fechaInicio = fechaInicio;
        campos.fechaFin = fechaFin;
      }
    }
  }
  const r = await lockers.cambiarEstado({ numero, estado, campos, idRegistrador: req.usuario.id });
  r.error ? err(res, r.error) : res.json({ ok: true });
}));

// Pagos
router.post('/lockers/:numero/pagos', requiereRol(ADMIN, DUENO, 'Usuario'), wrap(async (req, res) => {
  const numero = entero(req.params.numero);
  const costo = Number(req.body.costo);
  const { metodo, fechaInicio } = req.body;
  if (!numero) return err(res, 'N\u00famero de locker no v\u00e1lido.');
  if (!COSTOS_VALIDOS.includes(costo)) return err(res, 'Costo no v\u00e1lido (3000, 3500 o 4000).');
  if (!METODOS.includes(metodo)) return err(res, 'M\u00e9todo no v\u00e1lido.');
  if (!esFechaValida(fechaInicio)) return err(res, 'Fecha de inicio no v\u00e1lida.');
  const anio = Number(fechaInicio.slice(0, 4));
  const monto = calcularMonto(costo, metodo, fechaInicio);
  const r = await pagos.registrarPago({ numero, costo, metodo, fechaInicio, monto, anio, soloPersona: req.usuario.rol === 'Usuario' ? req.usuario.id : null });
  r.error ? err(res, r.error) : res.status(201).json(r.pago);
}));

router.get('/lockers/:numero/pagos', gestores, wrap(async (req, res) => {
  const numero = entero(req.params.numero);
  if (!numero) return err(res, 'N\u00famero de locker no v\u00e1lido.');
  res.json(await pagos.pagosDeLocker(numero));
}));

// Avisos
router.get('/avisos', gestores, wrap(async (req, res) =>
  res.json(await pagos.avisos(req.query.noLeidos === 'true'))));

router.put('/avisos/:id/leido', gestores, wrap(async (req, res) => {
  const id = entero(req.params.id);
  if (!id) return err(res, 'Id no v\u00e1lido.');
  (await pagos.marcarLeido(id)) ? res.json({ ok: true }) : res.status(404).json({ error: 'Aviso no encontrado' });
}));

// Reportes: solo Administrador
router.get('/reportes/ingresos', requiereRol(ADMIN), wrap(async (req, res) => {
  const anio = entero(req.query.anio) || new Date().getFullYear();
  const porSeccion = await pagos.ingresosPorSeccion(anio);
  res.json({ anio, porSeccion, total: porSeccion.reduce((s, x) => s + x.total, 0) });
}));

module.exports = router;
