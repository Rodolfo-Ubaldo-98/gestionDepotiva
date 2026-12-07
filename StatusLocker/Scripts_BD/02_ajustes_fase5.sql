-- Ajustes de la Fase 5 (idempotente). Ejecutar después de 01_schema.sql.
-- Un Propietario tiene el dato "activo" (sí/no), que no estaba en locker_asignacion.
ALTER TABLE locker_asignacion ADD COLUMN IF NOT EXISTS propietario_activo BOOLEAN;
