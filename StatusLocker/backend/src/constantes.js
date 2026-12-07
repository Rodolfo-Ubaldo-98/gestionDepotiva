// Roles y estatus compartidos (coinciden con el seed de 01_schema.sql)
module.exports = {
  ROL: { ADMINISTRADOR: 1, DUENO: 2, USUARIO: 3, EMPLEADO: 4 },
  NOMBRE_ROL: { 1: 'Administrador', 2: 'Dueño/Concesionario', 3: 'Usuario', 4: 'Empleado' },
  // El registro público solo acepta estos tipos; el servidor decide el rol
  TIPOS_CUENTA: { Usuario: 3, Empleado: 4 },
  ESTATUS: ['Pendiente', 'Activo', 'Rechazado', 'Inactivo'],
  MUESTRAS_FACIALES: 3,
  TAM_DESCRIPTOR: 128,          // floats de face-api.js (128 x 4 = 512 bytes)
  MAX_FOTO_BYTES: 2 * 1024 * 1024
};
