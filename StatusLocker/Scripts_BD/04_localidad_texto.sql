-- Localidad como texto libre (la captura el usuario). Idempotente.
ALTER TABLE persona ADD COLUMN IF NOT EXISTS localidad_texto VARCHAR(100);
