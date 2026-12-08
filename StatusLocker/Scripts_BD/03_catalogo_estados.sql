-- Catálogo de estados (32 entidades). Idempotente: no duplica si se ejecuta varias veces.
INSERT INTO estado (nombre)
SELECT v.nombre
FROM (VALUES
  ('Aguascalientes'), ('Baja California'), ('Baja California Sur'), ('Campeche'),
  ('Chiapas'), ('Chihuahua'), ('Ciudad de México'), ('Coahuila'), ('Colima'),
  ('Durango'), ('Guanajuato'), ('Guerrero'), ('Hidalgo'), ('Jalisco'),
  ('México'), ('Michoacán'), ('Morelos'), ('Nayarit'), ('Nuevo León'),
  ('Oaxaca'), ('Puebla'), ('Querétaro'), ('Quintana Roo'), ('San Luis Potosí'),
  ('Sinaloa'), ('Sonora'), ('Tabasco'), ('Tamaulipas'), ('Tlaxcala'),
  ('Veracruz'), ('Yucatán'), ('Zacatecas')
) AS v(nombre)
WHERE NOT EXISTS (SELECT 1 FROM estado e WHERE e.nombre = v.nombre);
