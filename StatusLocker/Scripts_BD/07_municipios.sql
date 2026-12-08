-- Catalogo de municipios (parte 1), sin acentos. Requiere 06_estados.sql.
-- Se puede ejecutar varias veces sin duplicar.
BEGIN;

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Aguascalientes'), ('Asientos'), ('Calvillo'), ('Cosio'), ('El Llano'), ('Jesus Maria'), ('Pabellon de Arteaga'),
		('Rincon de Romos'), ('San Francisco de los Romo'), ('San Jose de Gracia'), ('Tepezala')) AS v(nombre)
WHERE e.nombre = 'Aguascalientes'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Ensenada'), ('Mexicali'), ('Playas de Rosarito'), ('San Felipe'), ('San Quintin'), ('Tecate'), ('Tijuana')) AS v(nombre)
WHERE e.nombre = 'Baja California'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Comondu'), ('La Paz'), ('Loreto'), ('Los Cabos'), ('Mulege')) AS v(nombre)
WHERE e.nombre = 'Baja California Sur'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Calakmul'), ('Calkini'), ('Campeche'), ('Candelaria'), ('Carmen'), ('Champoton'), ('Dzitbalche'), ('Escarcega'),
		('Hecelchakan'), ('Hopelchen'), ('Palizada'), ('Seybaplaya'), ('Tenabo')) AS v(nombre)
WHERE e.nombre = 'Campeche'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Alvaro Obregon'), ('Azcapotzalco'), ('Benito Juarez'), ('Coyoacan'), ('Cuajimalpa de Morelos'), ('Cuauhtemoc'),
		('Gustavo A. Madero'), ('Iztacalco'), ('Iztapalapa'), ('La Magdalena Contreras'), ('Miguel Hidalgo'), ('Milpa Alta'),
		('Tlahuac'), ('Tlalpan'), ('Venustiano Carranza'), ('Xochimilco')) AS v(nombre)
WHERE e.nombre = 'Ciudad de Mexico'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Armeria'), ('Colima'), ('Comala'), ('Coquimatlan'), ('Cuauhtemoc'), ('Ixtlahuacan'), ('Manzanillo'),
		('Minatitlan'), ('Tecoman'), ('Villa de Alvarez')) AS v(nombre)
WHERE e.nombre = 'Colima'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Amacuzac'), ('Atlatlahucan'), ('Axochiapan'), ('Ayala'), ('Coatetelco'), ('Coatlan del Rio'), ('Cuautla'), ('Cuernavaca'),
		('Emiliano Zapata'), ('Huitzilac'), ('Hueyapan'), ('Jantetelco'), ('Jiutepec'), ('Jojutla'), ('Jonacatepec de Leandro Valle'),
		('Mazatepec'), ('Miacatlan'), ('Ocuituco'), ('Puente de Ixtla'), ('Temixco'), ('Temoac'), ('Tepalcingo'), ('Tepoztlan'),
		('Tetecala'), ('Tetela del Volcan'), ('Tlalnepantla'), ('Tlaltizapan de Zapata'), ('Tlaquiltenango'), ('Tlayacapan'),
		('Totolapan'), ('Xochitepec'), ('Xoxocotla'), ('Yautepec'), ('Yecapixtla'), ('Zacatepec'), ('Zacualpan de Amilpas')) AS v(nombre)
WHERE e.nombre = 'Morelos'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Acaponeta'), ('Ahuacatlan'), ('Amatlan de Canas'), ('Bahia de Banderas'), ('Compostela'), ('Del Nayar'), ('Huajicori'),
		('Ixtlan del Rio'), ('Jala'), ('La Yesca'), ('Rosamorada'), ('Ruiz'), ('San Blas'), ('San Pedro Lagunillas'),
		('Santa Maria del Oro'), ('Santiago Ixcuintla'), ('Tecuala'), ('Tepic'), ('Tuxpan'), ('Xalisco')) AS v(nombre)
WHERE e.nombre = 'Nayarit'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Abasolo'), ('Agualeguas'), ('Allende'), ('Anahuac'), ('Apodaca'), ('Aramberri'), ('Bustamante'), ('Cadereyta Jimenez'),
		('Cerralvo'), ('China'), ('Cienega de Flores'), ('Doctor Arroyo'), ('Doctor Coss'), ('Doctor Gonzalez'), ('El Carmen'),
		('Galeana'), ('Garcia'), ('General Bravo'), ('General Escobedo'), ('General Teran'), ('General Trevino'),
		('General Zaragoza'), ('General Zuazua'), ('Guadalupe'), ('Hidalgo'), ('Higueras'), ('Hualahuises'), ('Iturbide'),
		('Juarez'), ('Lampazos de Naranjo'), ('Linares'), ('Los Aldamas'), ('Los Herreras'), ('Los Ramones'), ('Marin'),
		('Melchor Ocampo'), ('Mier y Noriega'), ('Mina'), ('Montemorelos'), ('Monterrey'), ('Paras'), ('Pesqueria'), ('Rayones'),
		('Sabinas Hidalgo'), ('Salinas Victoria'), ('San Nicolas de los Garza'), ('San Pedro Garza Garcia'), ('Santa Catarina'),
		('Santiago'), ('Vallecillo'), ('Villaldama')) AS v(nombre)
WHERE e.nombre = 'Nuevo Leon'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Amealco de Bonfil'), ('Arroyo Seco'), ('Cadereyta de Montes'), ('Colon'), ('Corregidora'), ('El Marques'),
		('Ezequiel Montes'), ('Huimilpan'), ('Jalpan de Serra'), ('Landa de Matamoros'), ('Pedro Escobedo'), ('Penamiller'),
		('Pinal de Amoles'), ('Queretaro'), ('San Joaquin'), ('San Juan del Rio'), ('Tequisquiapan'), ('Toliman')) AS v(nombre)
WHERE e.nombre = 'Queretaro'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Bacalar'), ('Benito Juarez'), ('Cozumel'), ('Felipe Carrillo Puerto'), ('Isla Mujeres'), ('Jose Maria Morelos'),
		('Lazaro Cardenas'), ('Othon P. Blanco'), ('Puerto Morelos'), ('Solidaridad'), ('Tulum')) AS v(nombre)
WHERE e.nombre = 'Quintana Roo'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

INSERT INTO municipio (id_estado, nombre)
SELECT e.id_estado, v.nombre FROM estado e,
(VALUES ('Balancan'), ('Cardenas'), ('Centla'), ('Centro'), ('Comalcalco'), ('Cunduacan'), ('Emiliano Zapata'), ('Huimanguillo'),
		('Jalapa'), ('Jalpa de Mendez'), ('Jonuta'), ('Macuspana'), ('Nacajuca'), ('Paraiso'), ('Tacotalpa'), ('Teapa'),
		('Tenosique')) AS v(nombre)
WHERE e.nombre = 'Tabasco'
  AND NOT EXISTS (SELECT 1 FROM municipio m WHERE m.id_estado = e.id_estado AND m.nombre = v.nombre);

COMMIT;
