// Status Locker - demo de front sin base de datos (datos en localStorage)
const K = { lockers: 'sl_lockers', users: 'sl_users', pagos: 'sl_pagos', sesion: 'sl_sesion' };
const TOTAL = 1008;
const LIMITE_H = 530;      // POR DEFINIR: distribución provisional (1-530 H, 531-1008 M)
const MAX_LOCKERS = 3;     // POR DEFINIR: máximo de lockers por usuario
const ESTADOS = ['Propietario', 'Rentado', 'Prestado', 'Empleados', 'Disponible', 'NoIdentificado'];
const CAMPOS = {
  Propietario: [['nombre', 'Nombre'], ['accion', 'Número de acción'], ['activo', 'Activo (Sí/No)']],
  Rentado: [['usuario', 'Usuario'], ['inicio', 'Inicio', 'date'], ['fin', 'Fin', 'date'], ['recibo', 'Recibo']],
  Prestado: [['usuario', 'Usuario'], ['propietario', 'Propietario'], ['accion', 'Acción'], ['periodo', 'Periodo']],
  Empleados: [['nombre', 'Nombre'], ['asignacion', 'Fecha de asignación', 'date']],
  Disponible: [], NoIdentificado: []
};

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dinero = v => v.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const grabar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const seccion = n => n <= LIMITE_H ? 'H' : 'M';
const hoy = () => new Date().toISOString().slice(0, 10);

// ---------- Datos ----------
function generarLockers() {
  return Array.from({ length: TOTAL }, (_, i) => {
    const numero = i + 1, r = (numero * 7919) % 100;
    const estado = r < 20 ? 'Propietario' : r < 45 ? 'Rentado' : r < 52 ? 'Prestado' : r < 58 ? 'Empleados' : r < 95 ? 'Disponible' : 'NoIdentificado';
    return { numero, seccion: seccion(numero), estado, datos: {}, idPersona: null };
  });
}
let lockers = leer(K.lockers, null);
if (!lockers || lockers.length !== TOTAL || lockers[0].idPersona === undefined) { lockers = generarLockers(); grabar(K.lockers, lockers); }
let users = leer(K.users, null);
let pagos = leer(K.pagos, []);

async function hash(t) {
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sl:' + t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  return btoa(unescape(encodeURIComponent('sl:' + t)));
}
async function iniciarUsuarios() {
  if (users) return;
  users = [{ id: 1, nombre: 'Administrador', correo: 'admin@statuslocker.com', rol: 'Administrador', estatus: 'Activo',
    pass: await hash('Admin123'), fecha: new Date().toISOString() }];
  grabar(K.users, users);
}

// Renta con corte al 31 de diciembre
function calcular(costo, metodo, inicio) {
  const f = new Date(inicio + 'T00:00:00');
  if (isNaN(f)) return 0;
  if (metodo === 'Meses') return costo / 12 * (12 - f.getMonth());
  const dias = Math.round((new Date(f.getFullYear(), 11, 31) - f) / 86400000) + 1;
  return costo / 365 * dias;
}

function aviso(msg) { $('toastMsg').textContent = msg; bootstrap.Toast.getOrCreateInstance($('toast'), { delay: 3000 }).show(); }
const modal = new bootstrap.Modal($('modalGen'));
function abrirModal(titulo, cuerpo, onOk, okTexto = 'Guardar') {
  $('gTitulo').textContent = titulo; $('gCuerpo').innerHTML = cuerpo; $('gOk').textContent = okTexto;
  $('formGen').onsubmit = e => { e.preventDefault(); if (onOk() !== false) modal.hide(); };
  modal.show();
}

// ---------- Sesión ----------
let yo = null;
function entrar(u) {
  yo = u; sessionStorage.setItem(K.sesion, u.id);
  $('vistaAuth').classList.add('d-none'); $('vistaApp').classList.remove('d-none');
  $('quien').textContent = `${u.nombre} · ${u.rol}`;
  const items = u.rol === 'Administrador' ? [['dash', 'Dashboard', 'speedometer2'], ['usuarios', 'Usuarios', 'people'], ['lockers', 'Lockers', 'grid-3x3-gap']]
    : u.rol === 'Usuario' ? [['rentar', 'Rentar locker', 'key'], ['mis', 'Mis lockers', 'safe']]
    : [['emp', 'Mi cuenta', 'person-badge']];
  $('menu').innerHTML = items.map(([id, t, i]) => `<li class="nav-item"><a href="#" class="nav-link" data-v="${id}"><i class="bi bi-${i}"></i> ${t}</a></li>`).join('');
  $('menu').onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); ir(a.dataset.v); } };
  ir(items[0][0]);
}
function ir(v) {
  document.querySelectorAll('#menu .nav-link').forEach(a => a.classList.toggle('active', a.dataset.v === v));
  ({ dash: vDash, usuarios: vUsuarios, lockers: vLockers, rentar: vRentar, mis: vMis, emp: vEmp })[v]();
}
$('btnSalir').onclick = () => { sessionStorage.removeItem(K.sesion); location.reload(); };

// ---------- Login / Registro ----------
$('tabsAuth').onclick = e => {
  const t = e.target.dataset.t; if (!t) return;
  document.querySelectorAll('#tabsAuth .nav-link').forEach(b => b.classList.toggle('active', b.dataset.t === t));
  $('formLogin').classList.toggle('d-none', t !== 'login'); $('formRegistro').classList.toggle('d-none', t !== 'registro');
  if (t !== 'registro') apagarCam();
};
function error(id, m) { $(id).textContent = m; $(id).classList.toggle('d-none', !m); }

$('formLogin').onsubmit = async e => {
  e.preventDefault(); error('lgError', '');
  const u = users.find(x => x.correo === $('lgCorreo').value.trim().toLowerCase());
  if (!u || u.pass !== await hash($('lgPass').value)) return error('lgError', 'Credenciales inválidas');
  // Solo tras validar la contraseña se informa el estatus
  if (u.estatus === 'Pendiente') return error('lgError', 'Tu cuenta está pendiente de aprobación.');
  if (u.estatus === 'Rechazado') return error('lgError', 'Tu registro fue rechazado.');
  if (u.estatus === 'Inactivo') return error('lgError', 'Tu cuenta está inactiva.');
  verificar2FA(u);
};

// ---------- Verificación en dos pasos (TOTP, compatible con Google Authenticator) ----------
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32Nuevo() { return [...crypto.getRandomValues(new Uint8Array(20))].map(b => B32[b % 32]).join(''); }
function b32Bytes(s) {
  let bits = '', out = [];
  for (const c of s) bits += B32.indexOf(c).toString(2).padStart(5, '0');
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(out);
}
async function totp(secreto, paso) {
  const msg = new Uint8Array(8); new DataView(msg.buffer).setUint32(4, paso);
  const key = await crypto.subtle.importKey('raw', b32Bytes(secreto), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg)), o = h[19] & 15;
  const n = (((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000;
  return String(n).padStart(6, '0');
}
// Acepta el código actual y el anterior/siguiente (desfase de reloj)
async function codigoValido(secreto, codigo) {
  const p = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) if (await totp(secreto, p + d) === codigo) return true;
  return false;
}
function verificar2FA(u) {
  if (!(window.crypto && crypto.subtle)) { aviso('Este navegador no permite la verificación en dos pasos.'); return; }
  const nuevo = !u.totp, secreto = u.totp || b32Nuevo();
  const uri = `otpauth://totp/StatusLocker:${encodeURIComponent(u.correo)}?secret=${secreto}&issuer=StatusLocker`;
  const cuerpo = (nuevo ? `<p class="small">Escanea el código con <b>Google Authenticator</b> (o ingresa la clave manualmente) y escribe el código de 6 dígitos que muestra.</p>
      <div id="qr" class="d-flex justify-content-center mb-2"></div><p class="text-center small text-muted">Clave: <code>${secreto}</code></p>`
    : '<p class="small">Escribe el código de 6 dígitos de Google Authenticator para confirmar que eres tú.</p>')
    + '<input id="g2Cod" class="form-control form-control-lg text-center" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code"><div id="g2Err" class="text-danger small mt-2"></div>';
  abrirModal(nuevo ? 'Configura la verificación en dos pasos' : 'Verificación en dos pasos', cuerpo, () => {
    (async () => {
      if (!await codigoValido(secreto, $('g2Cod').value.trim())) { $('g2Err').textContent = 'Código incorrecto. Inténtalo de nuevo.'; return; }
      if (nuevo) { u.totp = secreto; grabar(K.users, users); }
      modal.hide(); entrar(u);
    })();
    return false;
  }, 'Verificar');
  if (nuevo && window.QRCode) new QRCode($('qr'), { text: uri, width: 170, height: 170 });
  setTimeout(() => $('g2Cod').focus(), 400);
}

// Cámara: tomas[0] = foto, tomas[1..3] = muestras faciales
let stream = null, tomas = [];
const ETQ = ['Foto', 'Muestra 1', 'Muestra 2', 'Muestra 3'];
function pintarSlots() {
  $('slots').innerHTML = ETQ.map((t, i) => tomas[i] ? `<div class="slot ok"><img src="${tomas[i]}"></div>` : `<div class="slot">${t}</div>`).join('');
  $('btnCap').disabled = !stream || tomas.length >= 4;
  $('btnCap').textContent = tomas.length < 4 ? `Capturar ${ETQ[tomas.length].toLowerCase()}` : 'Completo';
}
function apagarCam() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; $('video').srcObject = null; $('camVacia').classList.remove('d-none'); $('btnCam').textContent = 'Encender cámara'; pintarSlots();
}
$('btnCam').onclick = async () => {
  if (stream) return apagarCam();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    $('video').srcObject = stream; $('camVacia').classList.add('d-none'); $('btnCam').textContent = 'Apagar cámara'; pintarSlots();
  } catch { error('rgError', 'No se pudo acceder a la cámara. Revisa los permisos del navegador.'); }
};
$('btnCap').onclick = () => {
  const c = $('canvas'); c.width = 320; c.height = 240;
  c.getContext('2d').drawImage($('video'), 0, 0, 320, 240);
  tomas.push(c.toDataURL('image/jpeg', 0.7)); pintarSlots();
};
$('btnLimpiar').onclick = () => { tomas = []; pintarSlots(); };
pintarSlots();

$('formRegistro').onsubmit = async e => {
  e.preventDefault(); error('rgError', '');
  const v = id => $(id).value.trim(), correo = v('rgCorreo').toLowerCase(), pass = $('rgPass').value;
  if (!v('rgNombre')) return error('rgError', 'El nombre es obligatorio.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return error('rgError', 'Correo no válido.');
  if (!/^\d{10,15}$/.test(v('rgTel'))) return error('rgError', 'Teléfono no válido (solo dígitos, mínimo 10).');
  if (!/^\d{5}$/.test(v('rgCP'))) return error('rgError', 'El C.P. debe tener 5 dígitos.');
  if (!v('rgEstado') || !v('rgMun') || !v('rgLoc')) return error('rgError', 'Completa estado, municipio y localidad.');
  if (pass.length < 8 || !/[A-Za-z]/.test(pass) || !/\d/.test(pass)) return error('rgError', 'La contraseña debe tener mínimo 8 caracteres con letras y números.');
  if (pass !== $('rgPass2').value) return error('rgError', 'Las contraseñas no coinciden.');
  if (users.some(u => u.correo === correo)) return error('rgError', 'Ese correo ya está registrado.');
  if (tomas.length < 4) return error('rgError', 'Captura la foto y las 3 muestras faciales.');
  if (!$('rgPriv').checked) return error('rgError', 'Debes aceptar el aviso de privacidad y el consentimiento biométrico.');
  users.push({ id: Math.max(...users.map(u => u.id)) + 1, nombre: v('rgNombre'), correo, telefono: v('rgTel'), cp: v('rgCP'),
    estado: v('rgEstado'), municipio: v('rgMun'), localidad: v('rgLoc'), rol: $('rgTipo').value, estatus: 'Pendiente',
    pass: await hash(pass), foto: tomas[0], rostros: tomas.slice(1), privacidad: true, fecha: new Date().toISOString() });
  grabar(K.users, users); apagarCam(); tomas = []; pintarSlots(); e.target.reset();
  document.querySelector('[data-t="login"]').click();
  aviso('Registro enviado. Espera la aprobación de un administrador.');
};

// ---------- Administrador: Dashboard ----------
function vDash() {
  const cont = Object.fromEntries(ESTADOS.map(e => [e, 0])), sec = { H: 0, M: 0 };
  lockers.forEach(l => { cont[l.estado]++; if (l.estado !== 'Disponible') sec[l.seccion]++; });
  const ocup = TOTAL - cont.Disponible;
  const anio = new Date().getFullYear(), ing = { H: 0, M: 0 };
  pagos.filter(p => p.anio === anio).forEach(p => ing[p.seccion] += p.monto);
  const tot = ing.H + ing.M, pct = x => tot ? (x / tot * 100).toFixed(1) : '0.0';
  const pend = users.filter(u => u.estatus === 'Pendiente').length;
  const kpi = (c, i, v, t) => `<div class="col-6 col-lg-3"><div class="panel kpi"><div class="ico" style="background:${c}"><i class="bi bi-${i}"></i></div><div><div class="v">${v}</div><div class="text-muted small">${t}</div></div></div></div>`;
  $('contenido').innerHTML = `
    <h4 class="fw-bold mb-3">Dashboard</h4>
    <div class="row g-3 mb-3">
      ${kpi('#2f80ed', 'safe2', TOTAL, 'Lockers totales')}
      ${kpi('#27ae60', 'check2-circle', ocup, 'Ocupados')}
      ${kpi('#8e9aaf', 'unlock', cont.Disponible, 'Disponibles')}
      ${kpi('#f2994a', 'hourglass-split', pend, 'Registros pendientes')}
    </div>
    <div class="row g-3">
      <div class="col-lg-7"><div class="panel"><h6 class="fw-bold mb-3">Lockers por estado</h6>
        ${ESTADOS.map(e => `<div class="mb-3"><div class="d-flex justify-content-between small"><span>${e === 'NoIdentificado' ? 'No identificado' : e}</span><b>${cont[e]}</b></div>
          <div class="barra"><div class="st-${e}" style="width:${cont[e] / TOTAL * 100}%"></div></div></div>`).join('')}
      </div></div>
      <div class="col-lg-5"><div class="panel mb-3"><h6 class="fw-bold">Ingresos ${anio}</h6>
        <div class="display-6 fw-bold text-success">${dinero(tot)}</div>
        <div class="mt-3 small d-flex justify-content-between"><span>Hombres</span><b>${dinero(ing.H)} (${pct(ing.H)}%)</b></div>
        <div class="barra mb-2"><div style="width:${pct(ing.H)}%;background:#2f80ed"></div></div>
        <div class="small d-flex justify-content-between"><span>Mujeres</span><b>${dinero(ing.M)} (${pct(ing.M)}%)</b></div>
        <div class="barra"><div style="width:${pct(ing.M)}%;background:#e056a0"></div></div></div>
        <div class="panel"><h6 class="fw-bold">Ocupación por sección</h6>
          <div class="small d-flex justify-content-between"><span>Hombres</span><b>${sec.H} / ${LIMITE_H}</b></div>
          <div class="barra mb-2"><div style="width:${sec.H / LIMITE_H * 100}%;background:#2f80ed"></div></div>
          <div class="small d-flex justify-content-between"><span>Mujeres</span><b>${sec.M} / ${TOTAL - LIMITE_H}</b></div>
          <div class="barra"><div style="width:${sec.M / (TOTAL - LIMITE_H) * 100}%;background:#e056a0"></div></div></div>
      </div>
    </div>`;
}

// ---------- Administrador: Usuarios ----------
let fEstatus = '';
function vUsuarios() {
  const lista = users.filter(u => u.rol !== 'Administrador' && (!fEstatus || u.estatus === fEstatus));
  const badge = { Pendiente: 'warning text-dark', Activo: 'success', Rechazado: 'danger', Inactivo: 'secondary' };
  $('contenido').innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3"><h4 class="fw-bold m-0">Usuarios</h4>
      <select id="fEst" class="form-select w-auto"><option value="">Todos</option>${['Pendiente', 'Activo', 'Rechazado', 'Inactivo'].map(s => `<option ${s === fEstatus ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="panel table-responsive"><table class="table align-middle mb-0"><thead><tr><th></th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estatus</th><th class="text-end">Acciones</th></tr></thead><tbody>
    ${lista.map(u => `<tr><td><img class="avatar" src="${u.foto || ''}" alt=""></td><td>${esc(u.nombre)}</td><td>${esc(u.correo)}</td>
      <td>${u.rol}</td><td><span class="badge text-bg-${badge[u.estatus]}">${u.estatus}</span></td>
      <td class="text-end">${u.estatus === 'Pendiente' ? `<button class="btn btn-sm btn-success" data-a="Activo" data-id="${u.id}">Aprobar</button> <button class="btn btn-sm btn-outline-danger" data-a="Rechazado" data-id="${u.id}">Rechazar</button>`
        : u.estatus === 'Activo' ? `<button class="btn btn-sm btn-outline-secondary" data-a="Inactivo" data-id="${u.id}">Desactivar</button>`
        : u.estatus === 'Inactivo' ? `<button class="btn btn-sm btn-outline-success" data-a="Activo" data-id="${u.id}">Reactivar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="text-center text-muted py-4">Sin registros</td></tr>'}
    </tbody></table></div>`;
  $('fEst').onchange = e => { fEstatus = e.target.value; vUsuarios(); };
  $('contenido').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const u = users.find(x => x.id == b.dataset.id); u.estatus = b.dataset.a; u.aprobador = yo.id; u.fechaAprobacion = hoy();
    grabar(K.users, users); aviso(`${u.nombre}: ${u.estatus}`); vUsuarios();
  });
}

// ---------- Administrador: edición de lockers ----------
let fEst = '', fSec = '', fNum = '';
function vLockers() {
  $('contenido').innerHTML = `<h4 class="fw-bold mb-3">Lockers</h4><div id="resumen" class="row g-3 mb-3"></div>
    <div class="panel mb-3 row g-2 mx-0"><div class="col-md-4"><input id="buscar" type="number" min="1" max="1008" class="form-control" placeholder="Número (1-1008)" value="${fNum}"></div>
    <div class="col-md-4"><select id="seccion" class="form-select"><option value="">Ambas secciones</option><option value="H">Hombres</option><option value="M">Mujeres</option></select></div>
    <div class="col-md-4 text-md-end text-muted align-self-center" id="conteo"></div></div>
    <div class="panel"><div id="grid" class="locker-grid"></div></div>`;
  $('seccion').value = fSec;
  $('seccion').onchange = e => { fSec = e.target.value; pintarGrid(); };
  $('buscar').oninput = e => { fNum = e.target.value; pintarGrid(); };
  $('grid').onclick = e => { const n = e.target.dataset.n; if (n) editar(lockers[n - 1]); };
  pintarGrid();
}
function pintarGrid() {
  const cont = Object.fromEntries(ESTADOS.map(e => [e, 0])); lockers.forEach(l => cont[l.estado]++);
  $('resumen').innerHTML = ESTADOS.map(e => `<div class="col-6 col-md-4 col-lg-2"><div class="res-card st-${e} ${fEst === e ? 'activo' : ''}" data-e="${e}"><div class="n">${cont[e]}</div><div>${e === 'NoIdentificado' ? 'No identificado' : e}</div></div></div>`).join('');
  $('resumen').querySelectorAll('.res-card').forEach(c => c.onclick = () => { fEst = fEst === c.dataset.e ? '' : c.dataset.e; pintarGrid(); });
  const num = parseInt(fNum);
  const lista = lockers.filter(l => (!fEst || l.estado === fEst) && (!fSec || l.seccion === fSec) && (!num || l.numero === num));
  $('conteo').textContent = `${lista.length} lockers mostrados`;
  $('grid').innerHTML = lista.map(l => `<div class="locker st-${l.estado}" data-n="${l.numero}" title="${l.estado}">${l.numero}</div>`).join('');
}
function editar(l) {
  const campos = est => (CAMPOS[est] || []).map(([k, t, tipo]) => `<div class="col-12"><label class="form-label">${t}</label><input class="form-control" data-k="${k}" type="${tipo || 'text'}" value="${esc(l.estado === est ? l.datos[k] : '')}" required></div>`).join('');
  abrirModal(`Locker ${l.numero} · ${l.seccion === 'H' ? 'Hombres' : 'Mujeres'}`,
    `<label class="form-label">Estado</label><select id="eEst" class="form-select mb-3">${ESTADOS.map(s => `<option ${s === l.estado ? 'selected' : ''}>${s}</option>`).join('')}</select><div id="eCampos" class="row g-2">${campos(l.estado)}</div>`,
    () => {
      const est = $('eEst').value, d = {}; document.querySelectorAll('#eCampos input').forEach(i => d[i.dataset.k] = i.value);
      l.estado = est; l.datos = d; if (est !== 'Rentado') l.idPersona = null;
      grabar(K.lockers, lockers); pintarGrid();
    });
  $('eEst').onchange = e => { $('eCampos').innerHTML = campos(e.target.value); };
}

// ---------- Usuario (cliente): rentar y ver sus lockers ----------
const misLockers = () => lockers.filter(l => l.idPersona === yo.id && l.estado === 'Rentado');
function vRentar() {
  $('contenido').innerHTML = `<h4 class="fw-bold">Rentar un locker</h4>
    <p class="text-muted">Elige un locker <b>disponible</b> (gris). Tienes ${misLockers().length} de ${MAX_LOCKERS} permitidos.</p>
    <div class="panel mb-3 row g-2 mx-0"><div class="col-md-4"><select id="seccion" class="form-select"><option value="">Ambas secciones</option><option value="H">Hombres</option><option value="M">Mujeres</option></select></div>
    <div class="col-md-4"><input id="buscar" type="number" class="form-control" placeholder="Número"></div>
    <div class="col-md-4 text-md-end align-self-center text-muted" id="conteo"></div></div>
    <div class="panel"><div id="grid" class="locker-grid"></div></div>`;
  const pintar = () => {
    const s = $('seccion').value, n = parseInt($('buscar').value);
    const lista = lockers.filter(l => (!s || l.seccion === s) && (!n || l.numero === n));
    $('conteo').textContent = `${lista.filter(l => l.estado === 'Disponible').length} disponibles`;
    $('grid').innerHTML = lista.map(l => l.estado === 'Disponible' ? `<div class="locker st-Disponible" data-n="${l.numero}">${l.numero}</div>`
      : l.idPersona === yo.id ? `<div class="locker st-Rentado mio">${l.numero}</div>` : `<div class="locker bloq">${l.numero}</div>`).join('');
  };
  $('seccion').onchange = $('buscar').oninput = pintar; pintar();
  $('grid').onclick = e => { const n = e.target.dataset.n; if (n) rentar(lockers[n - 1]); };
}
function rentar(l) {
  if (l.estado !== 'Disponible') return aviso('El locker ya no está disponible.');
  if (misLockers().length >= MAX_LOCKERS) return aviso(`Alcanzaste el máximo de ${MAX_LOCKERS} lockers.`);
  const sim = () => { const m = calcular(+$('rCosto').value, $('rMet').value, $('rIni').value); $('rMonto').textContent = dinero(m); return m; };
  abrirModal(`Rentar locker ${l.numero}`, `
    <div class="row g-2"><div class="col-6"><label class="form-label">Costo anual</label><select id="rCosto" class="form-select"><option>3000</option><option>3500</option><option>4000</option></select></div>
    <div class="col-6"><label class="form-label">Método</label><select id="rMet" class="form-select"><option value="Meses">Meses</option><option value="Dias">Días</option></select></div>
    <div class="col-12"><label class="form-label">Fecha de inicio</label><input id="rIni" type="date" class="form-control" value="${hoy()}" required></div></div>
    <div class="alert alert-success mt-3 mb-0">Total a pagar (hasta el 31 de dic.): <b id="rMonto"></b></div>`,
    () => {
      const ini = $('rIni').value; if (!ini) return false;
      const monto = sim(), recibo = 'R-' + Date.now(), anio = new Date(ini + 'T00:00:00').getFullYear();
      l.estado = 'Rentado'; l.idPersona = yo.id;
      l.datos = { usuario: yo.nombre, inicio: ini, fin: `${anio}-12-31`, recibo };
      pagos.push({ numero: l.numero, seccion: l.seccion, idPersona: yo.id, costo: +$('rCosto').value, metodo: $('rMet').value, inicio: ini, monto, anio, recibo, fecha: hoy() });
      grabar(K.lockers, lockers); grabar(K.pagos, pagos); aviso(`Locker ${l.numero} rentado. Recibo ${recibo}`); vRentar();
    }, 'Confirmar renta');
  ['rCosto', 'rMet', 'rIni'].forEach(i => $(i).oninput = sim); sim();
}
function vMis() {
  $('contenido').innerHTML = `<h4 class="fw-bold mb-3">Mis lockers</h4><div class="panel table-responsive"><table class="table mb-0"><thead><tr><th>Locker</th><th>Sección</th><th>Inicio</th><th>Fin</th><th>Recibo</th></tr></thead><tbody>
    ${misLockers().map(l => `<tr><td><b>${l.numero}</b></td><td>${l.seccion === 'H' ? 'Hombres' : 'Mujeres'}</td><td>${esc(l.datos.inicio)}</td><td>${esc(l.datos.fin)}</td><td>${esc(l.datos.recibo)}</td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted py-4">Aún no rentas ningún locker</td></tr>'}</tbody></table></div>`;
}
function vEmp() {
  $('contenido').innerHTML = `<div class="panel text-center py-5"><i class="bi bi-person-check-fill display-3 text-success"></i>
    <h4 class="fw-bold mt-3">Hola, ${esc(yo.nombre)}</h4><p class="text-muted mb-0">Tu registro con rostro está activo para el acceso al lugar de trabajo.</p></div>`;
}

// ---------- Inicio ----------
(async () => {
  await iniciarUsuarios();
  const u = users.find(x => x.id == sessionStorage.getItem(K.sesion));
  if (u && u.estatus === 'Activo') entrar(u);
})();
