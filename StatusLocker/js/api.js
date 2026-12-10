// Cliente de la API de Status Locker (Render). El token JWT vive solo en sessionStorage.
(function () {
  const BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? 'http://localhost:3000'
    : 'https://statuslocker-api.onrender.com';

  const CLAVE_TOKEN = 'sl_token';
  const CLAVE_USUARIO = 'sl_usuario';

  const token = () => sessionStorage.getItem(CLAVE_TOKEN);
  const usuario = () => {
    try { return JSON.parse(sessionStorage.getItem(CLAVE_USUARIO)); } catch { return null; }
  };

  function guardarSesion(r) {
    if (!r || !r.token) return;
    sessionStorage.setItem(CLAVE_TOKEN, r.token);
    sessionStorage.setItem(CLAVE_USUARIO, JSON.stringify({ rol: r.rol, nombre: r.nombre }));
  }

  function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_USUARIO);
  }

  // Error con los mensajes que devuelve el backend ({errores:[...]} o {error:'...'})
  class ApiError extends Error {
    constructor(status, mensajes) {
      super(mensajes.join(' '));
      this.status = status;
      this.mensajes = mensajes;
    }
  }

  async function llamar(metodo, ruta, cuerpo) {
    const headers = {};
    if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
    if (token()) headers.Authorization = 'Bearer ' + token();

    let resp;
    try {
      resp = await fetch(BASE + ruta, {
        method: metodo, headers,
        body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
      });
    } catch {
      throw new ApiError(0, ['No se pudo conectar con el servidor. Si estaba inactivo, espera un minuto e intenta de nuevo.']);
    }

    let datos = null;
    try { datos = await resp.json(); } catch { /* sin cuerpo */ }

    if (!resp.ok) {
      if (resp.status === 401 && token()) {
        cerrarSesion();
        if (typeof window.alExpirarSesion === 'function') window.alExpirarSesion();
      }
      const msgs = datos && (datos.errores || (datos.error && [datos.error])) || ['Error ' + resp.status];
      throw new ApiError(resp.status, msgs);
    }
    return datos;
  }

  const qs = p => {
    const s = new URLSearchParams(Object.entries(p || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
    return s ? '?' + s : '';
  };

  window.api = {
    BASE, ApiError, token, usuario, cerrarSesion,
    haySesion: () => !!token(),

    // Autenticación
    tiposCuenta: () => llamar('GET', '/api/auth/tipos-cuenta'),
    registro: datos => llamar('POST', '/api/auth/registro', datos),
    enviarCodigoRegistro: correo => llamar('POST', '/api/auth/registro/codigo', { correo }),
    registroGoogle: credential => llamar('POST', '/api/auth/registro/google', { credential }),
    async login(correo, password) {
      const r = await llamar('POST', '/api/auth/login', { correo, password });
      guardarSesion(r);
      return r;
    },
    async loginGoogle(credential) {
      const r = await llamar('POST', '/api/auth/google', { credential });
      guardarSesion(r);
      return r;
    },
    yo: () => llamar('GET', '/api/auth/yo'),

    // Catálogos
    estados: () => llamar('GET', '/api/catalogos/estados'),
    municipios: idEstado => llamar('GET', '/api/catalogos/municipios' + qs({ idEstado })),
    localidades: idMunicipio => llamar('GET', '/api/catalogos/localidades' + qs({ idMunicipio })),

    // Administración
    admin: {
      resumen: () => llamar('GET', '/api/admin/resumen'),
      usuarios: filtros => llamar('GET', '/api/admin/usuarios' + qs(filtros)),
      usuario: id => llamar('GET', '/api/admin/usuarios/' + id),
      async foto(id) {
        const r = await fetch(BASE + `/api/admin/usuarios/${id}/foto`, { headers: { Authorization: 'Bearer ' + token() } });
        if (!r.ok) return null;
        return URL.createObjectURL(await r.blob());
      },
      cambiarEstatus: (id, estatus) => llamar('PUT', `/api/admin/usuarios/${id}/estatus`, { estatus }),
      cambiarRol: (id, rol) => llamar('PUT', `/api/admin/usuarios/${id}/rol`, { rol })
    },
    identificarRostro: descriptor => llamar('POST', '/api/rostro/identificar', { descriptor }),

    // Lockers, pagos, avisos y reportes
    lockers: () => llamar('GET', '/api/lockers'),
    lockersResumen: () => llamar('GET', '/api/lockers/resumen'),
    rentar: (numero, fechaInicio, fechaFin) => llamar('POST', `/api/lockers/${numero}/rentar`, { fechaInicio, fechaFin }),
    cambiarEstadoLocker: (numero, datos) => llamar('PUT', `/api/lockers/${numero}/estado`, datos),
    registrarPago: (numero, datos) => llamar('POST', `/api/lockers/${numero}/pagos`, datos),
    pagos: numero => llamar('GET', `/api/lockers/${numero}/pagos`),
    misPagos: () => llamar('GET', '/api/lockers/mis-pagos'),
    avisos: noLeidos => llamar('GET', '/api/avisos' + qs({ noLeidos: noLeidos ? 'true' : '' })),
    marcarAvisoLeido: id => llamar('PUT', `/api/avisos/${id}/leido`),
    reporteIngresos: anio => llamar('GET', '/api/reportes/ingresos' + qs({ anio }))
  };
})();
