// Cálculo de renta anual con corte al 31 de diciembre
const COSTOS_VALIDOS = [3000, 3500, 4000];
const METODOS = ['Meses', 'Dias'];

function esFechaValida(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

// Meses: costo/12 x meses desde el mes de inicio (inclusive) hasta diciembre
// Dias:  costo/365 x días desde la fecha de inicio (inclusive) hasta el 31 de diciembre
function calcularMonto(costo, metodo, fechaInicio) {
  const [y, m, d] = fechaInicio.split('-').map(Number);
  let monto;
  if (metodo === 'Meses') {
    monto = costo / 12 * (12 - (m - 1));
  } else {
    const dias = (Date.UTC(y, 11, 31) - Date.UTC(y, m - 1, d)) / 86400000 + 1;
    monto = costo / 365 * dias;
  }
  return Math.round(monto * 100) / 100;
}

module.exports = { COSTOS_VALIDOS, METODOS, esFechaValida, calcularMonto };
