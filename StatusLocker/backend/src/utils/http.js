// Utilidades HTTP: manejo de errores async y traducción de ResultadoOperacion
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const enviar = (res, r, okStatus = 200, falloStatus = 400) =>
  r.exito ? res.status(okStatus).json(r.datos) : res.status(falloStatus).json({ errores: r.errores });

const entero = v => (/^\d+$/.test(String(v)) && Number(v) > 0 ? Number(v) : null);

module.exports = { wrap, enviar, entero };
