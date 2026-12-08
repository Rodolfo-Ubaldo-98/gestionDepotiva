-- Catalogo de estados (32 entidades), sin acentos para evitar problemas de codificacion.
-- Borra los estados/municipios de catalogo y los recarga (los municipios con 07_municipios.sql).
-- Si hay personas registradas con estado o municipio, se desvinculan antes de borrar.
BEGIN;

UPDATE persona SET id_estado = NULL, id_municipio = NULL, id_localidad = NULL;
DELETE FROM localidad;
DELETE FROM municipio;
DELETE FROM estado;
ALTER SEQUENCE estado_id_estado_seq RESTART WITH 1;
ALTER SEQUENCE municipio_id_municipio_seq RESTART WITH 1;

INSERT INTO estado (nombre) VALUES
  ('Aguascalientes'), ('Baja California'), ('Baja California Sur'), ('Campeche'),
  ('Chiapas'), ('Chihuahua'), ('Ciudad de Mexico'), ('Coahuila'), ('Colima'),
  ('Durango'), ('Guanajuato'), ('Guerrero'), ('Hidalgo'), ('Jalisco'),
  ('Mexico'), ('Michoacan'), ('Morelos'), ('Nayarit'), ('Nuevo Leon'),
  ('Oaxaca'), ('Puebla'), ('Queretaro'), ('Quintana Roo'), ('San Luis Potosi'),
  ('Sinaloa'), ('Sonora'), ('Tabasco'), ('Tamaulipas'), ('Tlaxcala'),
  ('Veracruz'), ('Yucatan'), ('Zacatecas');

COMMIT;
