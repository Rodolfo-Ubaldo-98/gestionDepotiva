// Módulos: registro con rostro, gestión de lockers y pagos, avisos y reportes
const MODELOS = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
const dinero = v => Number(v || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const modalLocker = new bootstrap.Modal($('modalLocker'));

// ---------- Pestañas Ingresar / Crear cuenta ----------
let catalogosCargados = false;
$('tabsAuth').onclick = e => {
  const t = e.target.dataset.t; if (!t) return;
  document.querySelectorAll('#tabsAuth .nav-link').forEach(b => b.classList.toggle('active', b.dataset.t === t));
  $('formLogin').classList.toggle('d-none', t !== 'login');
  $('formRegistro').classList.toggle('d-none', t !== 'registro');
  if (t !== 'registro') apagarCam();
  if (t === 'registro' && !catalogosCargados) cargarEstados();
};

function llenar(sel, filas) {
  const vacio = filas.length ? '—' : 'Sin datos (opcional)';
  sel.innerHTML = `<option value="">${vacio}</option>` + filas.map(f => `<option value="${f.id}">${esc(f.nombre)}</option>`).join('');
}
async function cargarEstados() {
  try { llenar($('rgEstado'), await api.estados()); catalogosCargados = true; } catch { /* sin catálogos */ }
}

// ---------- Cámara y muestras faciales ----------
const MUESTRAS = 3;
let stream = null, modelosListos = null;
let fotos = [], descriptores = [];

function pintarSlots() {
  $('slots').innerHTML = Array.from({ length: MUESTRAS }, (_, i) =>
    fotos[i] ? `<div class="slot ok"><img src="${fotos[i]}" alt="Muestra ${i + 1}"></div>` : `<div class="slot"><i class="bi bi-person-bounding-box fs-3"></i></div>`).join('');
}
pintarSlots();

function cargarModelos() {
  if (!modelosListos) modelosListos = Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODELOS),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODELOS),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODELOS)
  ]);
  return modelosListos;
}
function apagarCam() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; $('video').srcObject = null;
  $('camVacia').classList.remove('d-none'); $('btnCap').disabled = true; $('btnCam').textContent = 'Encender cámara';
}
$('btnCam').onclick = async () => {
  if (stream) return apagarCam();
  mostrarError('rgError', '');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    $('video').srcObject = stream; $('camVacia').classList.add('d-none');
    $('btnCap').disabled = false; $('btnCam').textContent = 'Apagar cámara';
    cargarModelos();
  } catch { mostrarError('rgError', 'No se pudo acceder a la cámara. Revisa los permisos del navegador.'); }
};
$('btnLimpiar').onclick = () => { fotos = []; descriptores = []; pintarSlots(); };
$('btnCap').onclick = async () => {
  if (fotos.length >= MUESTRAS) return aviso('Ya tienes las 3 muestras.');
  mostrarError('rgError', '');
  $('btnCap').disabled = true;
  try {
    await cargarModelos();
    const v = $('video');
    const det = await faceapi.detectSingleFace(v, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
    if (!det) return mostrarError('rgError', 'No se detectó un rostro. Acércate y mejora la iluminación.');
    const c = $('canvas'), w = 480, h = Math.round(w * v.videoHeight / v.videoWidth);
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    fotos.push(c.toDataURL('image/jpeg', 0.85));
    descriptores.push(Array.from(det.descriptor));
    pintarSlots();
  } catch { mostrarError('rgError', 'No se pudieron cargar los modelos de reconocimiento. Revisa tu conexión.'); }
  finally { $('btnCap').disabled = !stream; }
};

// ---------- Registro: datos normales + codigo por correo (Google opcional) ----------
let registroToken = null, codigoToken = null;
window.alGoogleRegistro = async resp => {
  mostrarError('rgError', '');
  try {
    const r = await api.registroGoogle(resp.credential);
    registroToken = r.registroToken; codigoToken = null;
    $('rgCorreo').value = r.correo;
    if (!$('rgNombre').value) $('rgNombre').value = r.nombre || '';
    $('rgCampos').classList.add('d-none');
    $('rgGoogleInfo').innerHTML = `<b>${esc(r.nombre || '')}</b><br>${esc(r.correo)}<br><span class="small">Datos obtenidos de Google. Solo falta capturar tus fotos.</span> <a href="#" id="rgQuitarGoogle">Usar otros datos</a>`;
    $('rgGoogleInfo').classList.remove('d-none');
    $('rgQuitarGoogle').onclick = ev => { ev.preventDefault(); reiniciarRegistro(); };
  } catch (x) { mostrarError('rgError', x.mensajes ? x.mensajes.join(' ') : x.message); }
};
function reiniciarRegistro() {
  registroToken = null; codigoToken = null;
  $('rgCampos').classList.remove('d-none'); $('rgGoogleInfo').classList.add('d-none');
}
$('btnEnviarCodigo').onclick = async () => {
  mostrarError('rgError', '');
  $('btnEnviarCodigo').disabled = true;
  try {
    const r = await api.enviarCodigoRegistro($('rgCorreo').value.trim());
    codigoToken = r.codigoToken;
    aviso('Te enviamos un código a tu correo. Vence en 10 minutos.');
  } catch (x) { mostrarError('rgError', x.mensajes ? x.mensajes.join(' ') : x.message); }
  finally { $('btnEnviarCodigo').disabled = false; }
};

$('formRegistro').onsubmit = async e => {
  e.preventDefault(); mostrarError('rgError', '');
  if (!registroToken && $('rgPass').value !== $('rgPass2').value) return mostrarError('rgError', 'Las contraseñas no coinciden.');
  if (fotos.length !== MUESTRAS) return mostrarError('rgError', `Captura las ${MUESTRAS} muestras faciales.`);
  const v = id => $(id).value || undefined;
  $('btnRegistrar').disabled = true;
  try {
    await api.registro({
      nombre: $('rgNombre').value.trim(), correo: $('rgCorreo').value.trim(), registroToken, codigoToken, codigo: $('rgCodigo').value.trim(),
      telefono: $('rgTel').value.trim(), cp: $('rgCP').value.trim(),
      idEstado: v('rgEstado'), municipio: $('rgMun').value.trim(), localidad: $('rgLoc').value.trim(), tipoCuenta: $('rgTipo').value,
      password: $('rgPass').value, aceptoPrivacidad: $('rgPriv').checked, foto: fotos[0], descriptores
    });
    apagarCam(); $('formRegistro').reset(); fotos = []; descriptores = []; pintarSlots(); reiniciarRegistro();
    document.querySelector('#tabsAuth [data-t="login"]').click();
    aviso('Registro enviado. Un administrador debe aprobar tu cuenta.');
  } catch (x) { mostrarError('rgError', x.mensajes ? x.mensajes.join(' ') : x.message); }
  finally { $('btnRegistrar').disabled = false; }
};

// ---------- Locker: edición y pagos (Administrador / Dueño) ----------
const ESTADOS = ['Disponible', 'Propietario', 'Rentado', 'Prestado', 'Empleados', 'NoIdentificado'];
const camposEstado = (l, e) => {
  const val = x => esc(l[x] ?? '');
  if (e === 'Propietario') return `
    <div class="col-md-6"><label class="form-label">Número de acción</label><input id="lkAccion" class="form-control" value="${val('numero_accion')}" maxlength="30"></div>
    <div class="col-md-6"><label class="form-label">Propietario</label><input id="lkProp" class="form-control" value="${val('nombre_propietario')}" maxlength="150"></div>
    <div class="col-12"><div class="form-check"><input type="checkbox" class="form-check-input" id="lkActivo" ${l.propietario_activo ? 'checked' : ''}><label class="form-check-label" for="lkActivo">Propietario activo</label></div></div>`;
  if (e === 'Rentado') return `
    <div class="col-12"><label class="form-label">Ocupante</label><input id="lkOcup" class="form-control" value="${val('nombre_ocupante')}" maxlength="150"></div>
    <div class="col-md-6"><label class="form-label">Inicio</label><input id="lkIni" type="date" class="form-control" value="${val('fecha_inicio')}"></div>
    <div class="col-md-6"><label class="form-label">Fin</label><input id="lkFin" type="date" class="form-control" value="${val('fecha_fin') || new Date().getFullYear() + '-12-31'}"></div>`;
  if (e === 'Prestado' || e === 'Empleados') return `
    <div class="col-12"><label class="form-label">Nombre del ocupante</label><input id="lkOcup" class="form-control" value="${val('nombre_ocupante')}" maxlength="150"></div>`;
  return '';
};

async function abrirLocker(l) {
  $('mlTitulo').textContent = `Locker ${l.numero} · Sección ${l.seccion}`;
  $('mlCuerpo').innerHTML = `
    <form id="formLk" class="row g-2">
      <div class="col-12"><label class="form-label">Estado</label>
        <select id="lkEstado" class="form-select">${ESTADOS.map(s => `<option ${s === l.estado ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <div id="lkCampos" class="row g-2 m-0 p-0">${camposEstado(l, l.estado)}</div>
      <div id="lkError" class="alert alert-danger py-2 d-none"></div>
      <div class="col-12"><button class="btn btn-primary">Guardar cambios</button></div>
    </form>
    <div id="lkPagos"></div>`;
  modalLocker.show();

  $('lkEstado').onchange = () => { $('lkCampos').innerHTML = camposEstado(l, $('lkEstado').value); };
  $('formLk').onsubmit = async e => {
    e.preventDefault(); mostrarError('lkError', '');
    const est = $('lkEstado').value, g = id => $(id) ? $(id).value.trim() : undefined;
    const datos = { estado: est };
    if (est === 'Propietario') Object.assign(datos, { numeroAccion: g('lkAccion'), nombrePropietario: g('lkProp'), propietarioActivo: $('lkActivo').checked });
    if (est === 'Rentado') Object.assign(datos, { nombreOcupante: g('lkOcup'), fechaInicio: g('lkIni'), fechaFin: g('lkFin') });
    if (est === 'Prestado' || est === 'Empleados') datos.nombreOcupante = g('lkOcup');
    try {
      await api.cambiarEstadoLocker(l.numero, datos);
      aviso('Locker actualizado.'); modalLocker.hide();
      const u = api.usuario(); vLockers(u);
    } catch (x) { mostrarError('lkError', x.mensajes ? x.mensajes.join(' ') : x.message); }
  };
  if (l.estado === 'Rentado') pintarPagos(l);
}

function abrirPagoUsuario(l) {
  $('mlTitulo').textContent = `Mi locker ${l.numero} · Sección ${l.seccion}`;
  $('mlCuerpo').innerHTML = '<div id="lkPagos"></div>';
  modalLocker.show();
  pintarPagos(l);
}

async function pintarPagos(l) {
  const cont = $('lkPagos');
  let lista = [];
  try { lista = api.usuario().rol === 'Usuario' ? (await api.misPagos()).filter(p => p.locker == l.numero) : await api.pagos(l.numero); } catch { /* sin pagos */ }
  cont.innerHTML = `
    <hr><h6 class="fw-bold">Pagos de renta</h6>
    <form id="formPago" class="row g-2 align-items-end ${api.usuario().rol === 'Usuario' ? '' : 'd-none'}">
      <div class="col-md-3"><label class="form-label">Costo anual</label>
        <select id="pgCosto" class="form-select"><option>3000</option><option>3500</option><option>4000</option></select></div>
      <div class="col-md-3"><label class="form-label">Método</label>
        <select id="pgMetodo" class="form-select"><option value="Meses">Por meses</option><option value="Dias">Por días</option></select></div>
      <div class="col-md-3"><label class="form-label">Inicio</label><input id="pgInicio" type="date" class="form-control" value="${new Date().toISOString().slice(0, 10)}"></div>
      <div class="col-md-3"><button class="btn btn-success w-100">Registrar pago</button></div>
      <div class="col-12"><div id="pgError" class="alert alert-danger py-2 d-none"></div></div>
    </form>
    <table class="table table-sm mt-3"><thead><tr><th>Recibo</th><th>Año</th><th>Método</th><th>Monto</th><th>Fecha</th></tr></thead><tbody>
      ${lista.length ? lista.map(p => `<tr><td>${esc(p.recibo)}</td><td>${p.anio}</td><td>${esc(p.metodo)}</td><td>${dinero(p.monto)}</td><td>${new Date(p.fecha_pago).toLocaleDateString('es-MX')}</td></tr>`).join('')
        : '<tr><td colspan="5" class="text-muted">Sin pagos registrados.</td></tr>'}
    </tbody></table>`;
  $('formPago').onsubmit = async e => {
    e.preventDefault(); mostrarError('pgError', '');
    try {
      const r = await api.registrarPago(l.numero, { costo: Number($('pgCosto').value), metodo: $('pgMetodo').value, fechaInicio: $('pgInicio').value });
      aviso(`Pago registrado: ${r.recibo} por ${dinero(r.monto)}`);
      pintarPagos(l);
    } catch (x) { mostrarError('pgError', x.mensajes ? x.mensajes.join(' ') : x.message); }
  };
}

// ---------- Mis pagos (Usuario) ----------
async function vMisPagos() {
  const c = $('contenido');
  c.onclick = null;
  c.innerHTML = '<p class="text-muted">Cargando pagos…</p>';
  let lista;
  try { lista = await api.misPagos(); } catch (x) { c.innerHTML = `<div class="alert alert-danger">${esc(x.message)}</div>`; return; }
  const total = lista.reduce((s, p) => s + p.monto, 0);
  c.innerHTML = `<h5 class="mb-3">Mis pagos</h5>
    <p class="text-muted">Los pagos los registra el administrador o el dueño al recibirlos. Total pagado: <b>${dinero(total)}</b></p>
    <table class="table table-sm bg-white"><thead><tr><th>Recibo</th><th>Locker</th><th>Año</th><th>Método</th><th>Monto</th><th>Fecha</th></tr></thead><tbody>
    ${lista.length ? lista.map(p => `<tr><td>${esc(p.recibo)}</td><td>${p.locker}</td><td>${p.anio}</td><td>${esc(p.metodo)}</td><td>${dinero(p.monto)}</td><td>${new Date(p.fecha_pago).toLocaleDateString('es-MX')}</td></tr>`).join('')
      : '<tr><td colspan="6" class="text-muted">Aún no tienes pagos registrados.</td></tr>'}
    </tbody></table>`;
}

// ---------- Avisos ----------
async function vAvisos() {
  const c = $('contenido');
  c.innerHTML = '<p class="text-muted">Cargando avisos…</p>';
  let lista;
  try { lista = await api.avisos(false); } catch (x) { c.innerHTML = `<div class="alert alert-danger">${esc(x.message)}</div>`; return; }
  c.innerHTML = `<h5 class="mb-3">Avisos</h5>` + (lista.length ? `<ul class="list-group">${lista.map(a => `
    <li class="list-group-item d-flex justify-content-between align-items-center ${a.leido ? 'text-muted' : 'fw-semibold'}">
      <span>${esc(a.mensaje)}<br><small class="text-muted">${new Date(a.fecha_creacion).toLocaleString('es-MX')}</small></span>
      ${a.leido ? '' : `<button class="btn btn-sm btn-outline-primary" data-id="${a.id_aviso}">Marcar leído</button>`}</li>`).join('')}</ul>`
    : '<p class="text-muted">No hay avisos.</p>');
  c.onclick = async e => {
    const b = e.target.closest('button[data-id]'); if (!b) return;
    try { await api.marcarAvisoLeido(b.dataset.id); vAvisos(); } catch (x) { aviso(x.message); }
  };
}

// ---------- Reportes (Administrador) ----------
async function vReportes() {
  const c = $('contenido');
  const anio = new Date().getFullYear();
  c.innerHTML = '<p class="text-muted">Cargando reporte…</p>';
  try {
    const [rep, res] = await Promise.all([api.reporteIngresos(anio), api.lockersResumen()]);
    const por = s => rep.porSeccion.find(x => x.seccion === s) || { total: 0, pagos: 0 };
    const cuenta = (s, e) => (res.find(x => x.seccion === s && x.estado === e) || { total: 0 }).total;
    c.innerHTML = `
      <h5 class="mb-3">Reporte ${rep.anio}</h5>
      <div class="row g-3 mb-4">
        <div class="col-md-4"><div class="card"><div class="card-body"><div class="text-muted small">Ingresos totales</div><div class="fs-4 fw-bold">${dinero(rep.total)}</div></div></div></div>
        <div class="col-md-4"><div class="card"><div class="card-body"><div class="text-muted small">Hombres (${por('H').pagos} pagos)</div><div class="fs-4 fw-bold">${dinero(por('H').total)}</div></div></div></div>
        <div class="col-md-4"><div class="card"><div class="card-body"><div class="text-muted small">Mujeres (${por('M').pagos} pagos)</div><div class="fs-4 fw-bold">${dinero(por('M').total)}</div></div></div></div>
      </div>
      <table class="table table-sm bg-white"><thead><tr><th>Estado</th><th>Hombres</th><th>Mujeres</th></tr></thead><tbody>
        ${ESTADOS.map(e => `<tr><td>${e}</td><td>${cuenta('H', e)}</td><td>${cuenta('M', e)}</td></tr>`).join('')}
      </tbody></table>`;
  } catch (x) { c.innerHTML = `<div class="alert alert-danger">${esc(x.message)}</div>`; }
}
