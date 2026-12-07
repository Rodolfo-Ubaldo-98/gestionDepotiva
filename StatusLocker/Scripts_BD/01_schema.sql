-- =====================================================================
-- Status Locker - Esquema PostgreSQL (idempotente: se puede ejecutar varias veces)
-- Fase 2. Ejecutar en la base de Render (psql, DBeaver o pgAdmin).
-- No inserta datos en estado, municipio ni localidad (se cargan con otro script).
-- =====================================================================
BEGIN;

-- ---------- Catálogos geográficos ----------
CREATE TABLE IF NOT EXISTS estado (
	id_estado   SERIAL PRIMARY KEY,
	nombre      VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS municipio (
	id_municipio SERIAL PRIMARY KEY,
	id_estado    INT NOT NULL REFERENCES estado(id_estado),
	nombre       VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS localidad (
	id_localidad SERIAL PRIMARY KEY,
	id_municipio INT NOT NULL REFERENCES municipio(id_municipio),
	nombre       VARCHAR(100) NOT NULL
);

-- ---------- Roles ----------
CREATE TABLE IF NOT EXISTS rol (
	id_rol      INT PRIMARY KEY,
	nombre_rol  VARCHAR(50) NOT NULL UNIQUE,
	descripcion VARCHAR(200)
);

INSERT INTO rol (id_rol, nombre_rol, descripcion) VALUES
	(1, 'Administrador',        'Aprueba registros, ve dashboard y reportes'),
	(2, 'Dueño/Concesionario',  'Edita lockers, registra pagos y recibe avisos'),
	(3, 'Usuario',              'Renta lockers disponibles'),
	(4, 'Empleado',             'Registro con rostro para acceso al lugar de trabajo')
ON CONFLICT (id_rol) DO NOTHING;

-- ---------- Persona ----------
CREATE TABLE IF NOT EXISTS persona (
	id_persona        SERIAL PRIMARY KEY,
	nombre            VARCHAR(100) NOT NULL,
	id_estado         INT REFERENCES estado(id_estado),
	id_municipio      INT REFERENCES municipio(id_municipio),
	id_localidad      INT REFERENCES localidad(id_localidad),
	cp                CHAR(5),
	telefono          VARCHAR(15),
	correo            VARCHAR(150) NOT NULL UNIQUE,
	foto              BYTEA,
	huella            BYTEA,                 -- Pendiente de definir lector
	huella_formato    VARCHAR(30),
	id_rol            INT NOT NULL REFERENCES rol(id_rol),
	activo            BOOLEAN NOT NULL DEFAULT FALSE,
	fecha_registro    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	estatus           VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
	password_hash     BYTEA NOT NULL,        -- PBKDF2 SHA-256, 32 bytes
	password_salt     BYTEA NOT NULL,        -- 16 bytes
	google_sub        VARCHAR(64) UNIQUE,    -- Identificador de Google (login con Google)
	intentos_fallidos INT NOT NULL DEFAULT 0,
	bloqueado_hasta   TIMESTAMPTZ,
	ultimo_acceso     TIMESTAMPTZ,
	acepto_privacidad BOOLEAN NOT NULL DEFAULT FALSE,
	fecha_aceptacion  TIMESTAMPTZ,
	id_aprobador      INT REFERENCES persona(id_persona),
	fecha_aprobacion  TIMESTAMPTZ,
	curp              CHAR(18),              -- Sensible: no devolver en listados ni en logs
	rfc               VARCHAR(13),           -- Sensible: no devolver en listados ni en logs
	numero_empleado   VARCHAR(20),
	CONSTRAINT ck_persona_estatus CHECK (estatus IN ('Pendiente', 'Activo', 'Rechazado', 'Inactivo')),
	CONSTRAINT ck_persona_correo_min CHECK (correo = LOWER(correo))
);

CREATE INDEX IF NOT EXISTS ix_persona_rol_estatus ON persona (id_rol, estatus);

-- ---------- Rostros (descriptor de 128 floats = 512 bytes) ----------
CREATE TABLE IF NOT EXISTS persona_rostro (
	id_rostro      SERIAL PRIMARY KEY,
	id_persona     INT NOT NULL REFERENCES persona(id_persona) ON DELETE CASCADE,
	descriptor     BYTEA NOT NULL,
	fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT ck_rostro_tamano CHECK (octet_length(descriptor) = 512)
);

CREATE INDEX IF NOT EXISTS ix_rostro_persona ON persona_rostro (id_persona);

-- Máximo 5 muestras por persona
CREATE OR REPLACE FUNCTION fn_limite_rostros() RETURNS TRIGGER AS $$
BEGIN
	IF (SELECT COUNT(*) FROM persona_rostro WHERE id_persona = NEW.id_persona) >= 5 THEN
		RAISE EXCEPTION 'Máximo 5 muestras faciales por persona';
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tg_limite_rostros ON persona_rostro;
CREATE TRIGGER tg_limite_rostros BEFORE INSERT ON persona_rostro
	FOR EACH ROW EXECUTE FUNCTION fn_limite_rostros();

-- ---------- Tarifas ----------
CREATE TABLE IF NOT EXISTS tarifa_renta (
	id_tarifa SERIAL PRIMARY KEY,
	monto     NUMERIC(10,2) NOT NULL UNIQUE
);

INSERT INTO tarifa_renta (monto) VALUES (3000), (3500), (4000)
ON CONFLICT (monto) DO NOTHING;

-- ---------- Lockers ----------
CREATE TABLE IF NOT EXISTS locker (
	id_locker SERIAL PRIMARY KEY,
	numero    INT NOT NULL UNIQUE,
	seccion   CHAR(1) NOT NULL,
	estado    VARCHAR(20) NOT NULL DEFAULT 'Disponible',
	id_tarifa INT REFERENCES tarifa_renta(id_tarifa),
	CONSTRAINT ck_locker_numero  CHECK (numero BETWEEN 1 AND 1008),
	CONSTRAINT ck_locker_seccion CHECK (seccion IN ('H', 'M')),
	CONSTRAINT ck_locker_estado  CHECK (estado IN ('Propietario', 'Rentado', 'Prestado', 'Empleados', 'Disponible', 'NoIdentificado'))
);

CREATE INDEX IF NOT EXISTS ix_locker_estado_seccion ON locker (estado, seccion);

-- Seed de 1,008 lockers (530 H y 478 M)
-- POR DEFINIR: distribución PROVISIONAL (1-530 Hombres, 531-1008 Mujeres).
-- Cambia v_total_hombres o el criterio cuando se confirme la distribución real.
DO $$
DECLARE
	v_total          INT := 1008;
	v_total_hombres  INT := 530;
BEGIN
	INSERT INTO locker (numero, seccion)
	SELECT n, CASE WHEN n <= v_total_hombres THEN 'H' ELSE 'M' END
	FROM generate_series(1, v_total) AS n
	ON CONFLICT (numero) DO NOTHING;
END $$;

-- ---------- Historial de asignaciones ----------
CREATE TABLE IF NOT EXISTS locker_asignacion (
	id_asignacion      SERIAL PRIMARY KEY,
	id_locker          INT NOT NULL REFERENCES locker(id_locker),
	estado             VARCHAR(20) NOT NULL,
	id_persona         INT REFERENCES persona(id_persona),
	nombre_ocupante    VARCHAR(150),
	numero_accion      VARCHAR(30),
	nombre_propietario VARCHAR(150),
	fecha_inicio       DATE,
	fecha_fin          DATE,
	recibo             VARCHAR(40),
	activa             BOOLEAN NOT NULL DEFAULT TRUE,
	id_registrado_por  INT REFERENCES persona(id_persona),
	fecha_registro     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT ck_asig_estado CHECK (estado IN ('Propietario', 'Rentado', 'Prestado', 'Empleados', 'Disponible', 'NoIdentificado'))
);

-- Una sola asignación activa por locker
CREATE UNIQUE INDEX IF NOT EXISTS ux_asignacion_activa ON locker_asignacion (id_locker) WHERE activa;

-- ---------- Pagos ----------
CREATE TABLE IF NOT EXISTS pago (
	id_pago          SERIAL PRIMARY KEY,
	id_locker        INT NOT NULL REFERENCES locker(id_locker),
	id_asignacion    INT REFERENCES locker_asignacion(id_asignacion),
	id_persona       INT REFERENCES persona(id_persona),
	costo_anual      NUMERIC(10,2) NOT NULL,
	metodo           VARCHAR(10) NOT NULL,
	fecha_inicio     DATE NOT NULL,
	monto_calculado  NUMERIC(10,2) NOT NULL,
	fecha_pago       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	anio             INT NOT NULL,
	recibo           VARCHAR(40),
	CONSTRAINT ck_pago_metodo CHECK (metodo IN ('Meses', 'Dias'))
);

CREATE INDEX IF NOT EXISTS ix_pago_anio ON pago (anio);

-- ---------- Avisos ----------
CREATE TABLE IF NOT EXISTS aviso (
	id_aviso          SERIAL PRIMARY KEY,
	id_locker         INT REFERENCES locker(id_locker),
	id_persona_origen INT REFERENCES persona(id_persona),
	mensaje           VARCHAR(500) NOT NULL,
	leido             BOOLEAN NOT NULL DEFAULT FALSE,
	fecha_creacion    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_aviso_leido ON aviso (leido, fecha_creacion);

COMMIT;
