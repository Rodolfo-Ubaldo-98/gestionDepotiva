-- Catálogo de municipios (parte 1). Requiere haber ejecutado 03_catalogo_estados.sql.
-- Idempotente: no duplica si se ejecuta varias veces.
SET client_encoding = 'UTF8';
BEGIN;

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Aguascalientes'), ('Asientos'), ('Calvillo'), ('Cosío'), ('El Llano'), ('Jesús María'), ('Pabellón de Arteaga'),
		('Rincón de Romos'), ('San Francisco de los Romo'), ('San José de Gracia'), ('Tepezalá')) AS v(nombre)
WHERE e.nombre = 'Aguascalientes'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Ensenada'), ('Mexicali'), ('Playas de Rosarito'), ('San Felipe'), ('San Quintín'), ('Tecate'), ('Tijuana')) AS v(nombre)
WHERE e.nombre = 'Baja California'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Comondú'), ('La Paz'), ('Loreto'), ('Los Cabos'), ('Mulegé')) AS v(nombre)
WHERE e.nombre = 'Baja California Sur'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Calakmul'), ('Calkiní'), ('Campeche'), ('Candelaria'), ('Carmen'), ('Champotón'), ('Dzitbalché'), ('Escárcega'),
		('Hecelchakán'), ('Hopelchén'), ('Palizada'), ('Seybaplaya'), ('Tenabo')) AS v(nombre)
WHERE e.nombre = 'Campeche'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Álvaro Obregón'), ('Azcapotzalco'), ('Benito Juárez'), ('Coyoacán'), ('Cuajimalpa de Morelos'), ('Cuauhtémoc'),
		('Gustavo A. Madero'), ('Iztacalco'), ('Iztapalapa'), ('La Magdalena Contreras'), ('Miguel Hidalgo'), ('Milpa Alta'),
		('Tláhuac'), ('Tlalpan'), ('Venustiano Carranza'), ('Xochimilco')) AS v(nombre)
WHERE e.nombre = 'Ciudad de México'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Armería'), ('Colima'), ('Comala'), ('Coquimatlán'), ('Cuauhtémoc'), ('Ixtlahuacán'), ('Manzanillo'),
		('Minatitlán'), ('Tecomán'), ('Villa de Álvarez')) AS v(nombre)
WHERE e.nombre = 'Colima'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Amacuzac'), ('Atlatlahucan'), ('Axochiapan'), ('Ayala'), ('Coatetelco'), ('Coatlán del Río'), ('Cuautla'), ('Cuernavaca'),
		('Emiliano Zapata'), ('Huitzilac'), ('Hueyapan'), ('Jantetelco'), ('Jiutepec'), ('Jojutla'), ('Jonacatepec de Leandro Valle'),
		('Mazatepec'), ('Miacatlán'), ('Ocuituco'), ('Puente de Ixtla'), ('Temixco'), ('Temoac'), ('Tepalcingo'), ('Tepoztlán'),
		('Tetecala'), ('Tetela del Volcán'), ('Tlalnepantla'), ('Tlaltizapán de Zapata'), ('Tlaquiltenango'), ('Tlayacapan'),
		('Totolapan'), ('Xochitepec'), ('Xoxocotla'), ('Yautepec'), ('Yecapixtla'), ('Zacatepec'), ('Zacualpan de Amilpas')) AS v(nombre)
WHERE e.nombre = 'Morelos'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Acaponeta'), ('Ahuacatlán'), ('Amatlán de Cañas'), ('Bahía de Banderas'), ('Compostela'), ('Del Nayar'), ('Huajicori'),
		('Ixtlán del Río'), ('Jala'), ('La Yesca'), ('Rosamorada'), ('Ruiz'), ('San Blas'), ('San Pedro Lagunillas'),
		('Santa María del Oro'), ('Santiago Ixcuintla'), ('Tecuala'), ('Tepic'), ('Tuxpan'), ('Xalisco')) AS v(nombre)
WHERE e.nombre = 'Nayarit'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Abasolo'), ('Agualeguas'), ('Allende'), ('Anáhuac'), ('Apodaca'), ('Aramberri'), ('Bustamante'), ('Cadereyta Jiménez'),
		('Cerralvo'), ('China'), ('Ciénega de Flores'), ('Doctor Arroyo'), ('Doctor Coss'), ('Doctor González'), ('El Carmen'),
		('Galeana'), ('García'), ('General Bravo'), ('General Escobedo'), ('General Terán'), ('General Treviño'),
		('General Zaragoza'), ('General Zuazua'), ('Guadalupe'), ('Hidalgo'), ('Higueras'), ('Hualahuises'), ('Iturbide'),
		('Juárez'), ('Lampazos de Naranjo'), ('Linares'), ('Los Aldamas'), ('Los Herreras'), ('Los Ramones'), ('Marín'),
		('Melchor Ocampo'), ('Mier y Noriega'), ('Mina'), ('Montemorelos'), ('Monterrey'), ('Parás'), ('Pesquería'), ('Rayones'),
		('Sabinas Hidalgo'), ('Salinas Victoria'), ('San Nicolás de los Garza'), ('San Pedro Garza García'), ('Santa Catarina'),
		('Santiago'), ('Vallecillo'), ('Villaldama')) AS v(nombre)
WHERE e.nombre = 'Nuevo León'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Amealco de Bonfil'), ('Arroyo Seco'), ('Cadereyta de Montes'), ('Colón'), ('Corregidora'), ('El Marqués'),
		('Ezequiel Montes'), ('Huimilpan'), ('Jalpan de Serra'), ('Landa de Matamoros'), ('Pedro Escobedo'), ('Peñamiller'),
		('Pinal de Amoles'), ('Querétaro'), ('San Joaquín'), ('San Juan del Río'), ('Tequisquiapan'), ('Tolimán')) AS v(nombre)
WHERE e.nombre = 'Querétaro'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Bacalar'), ('Benito Juárez'), ('Cozumel'), ('Felipe Carrillo Puerto'), ('Isla Mujeres'), ('José María Morelos'),
		('Lázaro Cárdenas'), ('Othón P. Blanco'), ('Puerto Morelos'), ('Solidaridad'), ('Tulum')) AS v(nombre)
WHERE e.nombre = 'Quintana Roo'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Balancán'), ('Cárdenas'), ('Centla'), ('Centro'), ('Comalcalco'), ('Cunduacán'), ('Emiliano Zapata'), ('Huimanguillo'),
		('Jalapa'), ('Jalpa de Méndez'), ('Jonuta'), ('Macuspana'), ('Nacajuca'), ('Paraíso'), ('Tacotalpa'), ('Teapa'),
		('Tenosique')) AS v(nombre)
WHERE e.nombre = 'Tabasco'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

COMMIT;
