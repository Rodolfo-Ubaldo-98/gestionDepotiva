// Status Locker - front conectado a la API (login, Google, lockers, renta y usuarios)
const GOOGLE_CLIENT_ID = '873128683567-997j213elo72jp5a27o59dvfm66rd5jo.apps.googleusercontent.com';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const aviso = m => { $('toastMsg').textContent = m; bootstrap.Toast.getOrCreateInstance($('toast'), { delay: 3500 }).show(); };
const mostrarError = (id, m) => { $(id).textContent = m; $(id).classList.toggle('d-none', !m); };

// ---------- Sesión ----------
function entrar(u) {
  $('vistaAuth').classList.add('d-none');
  $('vistaApp').classList.remove('d-none');
  $('quien').textContent = `${u.nombre} · ${u.rol}`;
  const items = u.rol === 'Administrador' ? [['lockers', 'Lockers'], ['usuarios', 'Usuarios'], ['avisos', 'Avisos'], ['reportes', 'Reportes']]
    : u.rol === 'Usuario' ? [['lockers', 'Rentar / Mis lockers'], ['mispagos', 'Mis pagos']]
    : u.rol === 'Empleado' ? [['lockers', 'Lockers']]
    : [['lockers', 'Lockers'], ['avisos', 'Avisos']];
  $('menu').innerHTML = items.map(([v, t]) => `<li class="nav-item"><a href="#" class="nav-link text-white p-0" data-v="${v}">${t}</a></li>`).join('');
  $('menu').onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); ir(a.dataset.v, u); } };
  ir(items[0][0], u);
}
function ir(v, u) { ({ lockers: () => vLockers(u), usuarios: vUsuarios, avisos: () => vAvisos(), reportes: () => vReportes(), mispagos: () => vMisPagos() })[v](); }

$('btnSalir').onclick = () => { api.cerrarSesion(); location.reload(); };
window.alExpirarSesion = () => location.reload();

$('formLogin').onsubmit = async e => {
  e.preventDefault(); mostrarError('lgError', '');
  try { entrar(await api.login($('lgCorreo').value.trim().toLowerCase(), $('lgPass').value)); }
  catch (x) { mostrarError('lgError', x.message); }
};

async function alGoogle(resp) {
  if (!$('formRegistro').classList.contains('d-none')) return window.alGoogleRegistro(resp);
  mostrarError('lgError', '');
  try { entrar(await api.loginGoogle(resp.credential)); } catch (x) { mostrarError('lgError', x.message); }
}
function iniciarGoogle() {
  if (!window.google || !google.accounts) return setTimeout(iniciarGoogle, 300);
  google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: alGoogle });
  google.accounts.id.renderButton($('btnGoogle'), { theme: 'outline', size: 'large', text: 'signin_with', locale: 'es' });
  google.accounts.id.renderButton($('btnGoogleReg'), { theme: 'outline', size: 'large', text: 'signup_with', locale: 'es' });
}
iniciarGoogle();

// ---------- Lockers ----------
async function vLockers(u) {
  const c = $('contenido');
  c.innerHTML = '<p class="text-muted">Cargando lockers…</p>';
  let lista;
  try { lista = await api.lockers(); } catch (x) { c.innerHTML = `<div class="alert alert-danger">${esc(x.message)}</div>`; return; }
  const gestor = u.rol === 'Administrador' || u.rol === 'Dueño/Concesionario';
  const cuenta = lista.reduce((a, l) => (a[l.estado] = (a[l.estado] || 0) + 1, a), {});
  c.innerHTML = `
    <div class="d-flex flex-wrap gap-2 mb-3">${Object.entries(cuenta).map(([e, n]) => `<span class="badge lk ${e}">${esc(e)}: ${n}</span>`).join('')}</div>
    <div class="grid-lockers">${lista.map(l => `<button class="lk ${esc(l.estado)} ${l.mio ? 'mio' : ''}" data-n="${l.numero}" title="${esc(l.estado)}">${l.numero}</button>`).join('')}</div>`;
  c.querySelector('.grid-lockers').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const l = lista.find(x => x.numero == b.dataset.n);
    if (u.rol === 'Usuario' && l.estado === 'Disponible') return rentar(l, u);
    if (u.rol === 'Usuario' && l.mio) return abrirPagoUsuario(l);
    if (gestor) return detalle(l);
    aviso(`Locker ${l.numero}: ${l.estado}`);
  };
}

function rentar(l, u) {
  const anio = new Date().getFullYear();
  const inicio = new Date().toISOString().slice(0, 10);
  const fin = `${anio}-12-31`;
  if (!confirm(`¿Rentar el locker ${l.numero} del ${inicio} al ${fin}?`)) return;
  api.rentar(l.numero, inicio, fin)
    .then(() => { aviso('Locker rentado.'); vLockers(u); })
    .catch(x => aviso(x.message));
}

function detalle(l) { abrirLocker(l); }

// ---------- Usuarios (Administrador) ----------
async function vUsuarios() {
  const c = $('contenido');
  c.innerHTML = '<p class="text-muted">Cargando usuarios…</p>';
  let r;
  try { r = await api.admin.usuarios({ tamano: 100 }); } catch (x) { c.innerHTML = `<div class="alert alert-danger">${esc(x.message)}</div>`; return; }
  const id = p => p.id_persona ?? p.idPersona ?? p.id;
  c.innerHTML = `<table class="table table-sm bg-white align-middle"><thead><tr><th>Foto</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estatus</th><th></th></tr></thead><tbody>
    ${r.usuarios.map(p => `<tr><td><img data-foto="${id(p)}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:50%;background:#e9ecef"></td><td>${esc(p.nombre)}</td><td>${esc(p.correo)}</td><td>${esc(p.rol ?? p.id_rol)}</td><td>${esc(p.estatus)}</td>
      <td class="text-end">${['Activo', 'Rechazado', 'Inactivo'].filter(e => e !== p.estatus).map(e => `<button class="btn btn-sm btn-outline-secondary ms-1" data-id="${id(p)}" data-e="${e}">${e}</button>`).join('')}</td></tr>`).join('')}
    </tbody></table>`;
  c.querySelectorAll('img[data-foto]').forEach(async im => {
    const u = await api.admin.foto(im.dataset.foto);
    if (u) im.src = u;
  });
  c.onclick = async e => {
    const b = e.target.closest('button[data-e]'); if (!b) return;
    try { await api.admin.cambiarEstatus(b.dataset.id, b.dataset.e); aviso('Estatus actualizado.'); vUsuarios(); }
    catch (x) { aviso(x.message); }
  };
}

// ---------- Inicio ----------
(() => { if (api.haySesion() && api.usuario()) entrar(api.usuario()); })();
