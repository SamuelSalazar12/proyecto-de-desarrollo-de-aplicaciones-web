-- ============================================================================
-- Base de Datos: control_escolar
-- Proyecto: Sistema CRUD Control Escolar (HTML, CSS, JS, PHP + MySQL)
-- Incluye: Tablas relacionales, Vista (VIEW), Procedimientos Almacenados (SP),
--          Disparadores (TRIGGERS) de auditoria y datos iniciales.
-- ============================================================================

DROP DATABASE IF EXISTS control_escolar;
CREATE DATABASE control_escolar
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE control_escolar;

-- ----------------------------------------------------------------------------
-- 1. Tabla de usuarios (Autenticacion segura con password_hash)
-- ----------------------------------------------------------------------------
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nombre_completo VARCHAR(100) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Usuario inicial: admin / 1234
INSERT INTO usuarios (usuario, password_hash, nombre_completo) VALUES
('admin', '$2y$12$DN1qqXVSYI.sWhpxxRg1suzh/emJ8dtkd0Ud7z/t8ZQvV0DOexA.W', 'Administrador Escolar');

-- ----------------------------------------------------------------------------
-- 2. Tabla catalogo principal: carreras
-- ----------------------------------------------------------------------------
CREATE TABLE carreras (
  id INT AUTO_INCREMENT PRIMARY KEY,
  clave VARCHAR(10) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO carreras (id, clave, nombre) VALUES
(1, 'LM',  'Licenciatura en Matemáticas'),
(2, 'LCC', 'Licenciatura en Ciencias de la Computación'),
(3, 'ISW', 'Ingeniería de Software');

-- ----------------------------------------------------------------------------
-- 3. Tabla catalogo vinculado: alumnos (FK -> carreras.id)
-- ----------------------------------------------------------------------------
CREATE TABLE alumnos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  matricula VARCHAR(20) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(120) NOT NULL,
  carrera_id INT NOT NULL,
  foto VARCHAR(255) NOT NULL DEFAULT '',
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_alumnos_carrera
    FOREIGN KEY (carrera_id) REFERENCES carreras(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO alumnos (id, matricula, nombre, correo, carrera_id, foto) VALUES
(1, 'A2024001', 'Ana López Pérez', 'ana@correo.com', 2, ''),
(2, 'A2024002', 'Luis Chan Uc', 'luis@correo.com', 3, '');

-- ----------------------------------------------------------------------------
-- 4. Tabla de bitacora para los disparadores (Triggers)
-- ----------------------------------------------------------------------------
CREATE TABLE bitacora_alumnos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alumno_id INT NOT NULL,
  matricula VARCHAR(20) NOT NULL,
  accion ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
  detalle VARCHAR(255) NOT NULL,
  fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. Vista (Snapshot logico): vista_alumnos_detalle
--    Combina alumnos con la clave y nombre de su carrera vinculada.
-- ----------------------------------------------------------------------------
CREATE VIEW vista_alumnos_detalle AS
SELECT
  a.id,
  a.matricula,
  a.nombre,
  a.correo,
  a.carrera_id,
  c.clave AS carrera_clave,
  c.nombre AS carrera_nombre,
  a.foto,
  a.creado_en
FROM alumnos a
INNER JOIN carreras c ON a.carrera_id = c.id;

-- ----------------------------------------------------------------------------
-- 6. Procedimientos Almacenados (Stored Procedures)
-- ----------------------------------------------------------------------------
DELIMITER //

CREATE PROCEDURE sp_guardar_alumno(
  IN p_id INT,
  IN p_matricula VARCHAR(20),
  IN p_nombre VARCHAR(120),
  IN p_correo VARCHAR(120),
  IN p_carrera_id INT,
  IN p_foto VARCHAR(255)
)
BEGIN
  DECLARE v_existe INT DEFAULT 0;
  DECLARE v_id_resultado INT DEFAULT 0;

  SELECT COUNT(*) INTO v_existe
  FROM alumnos
  WHERE matricula = p_matricula
    AND (p_id IS NULL OR p_id = 0 OR id <> p_id);

  IF v_existe > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Esa matrícula ya está registrada.';
  END IF;

  IF p_id IS NULL OR p_id = 0 THEN
    INSERT INTO alumnos (matricula, nombre, correo, carrera_id, foto)
    VALUES (p_matricula, p_nombre, p_correo, p_carrera_id, p_foto);
    SET v_id_resultado = LAST_INSERT_ID();
  ELSE
    UPDATE alumnos
    SET matricula = p_matricula,
        nombre = p_nombre,
        correo = p_correo,
        carrera_id = p_carrera_id,
        foto = p_foto
    WHERE id = p_id;
    SET v_id_resultado = p_id;
  END IF;

  SELECT v_id_resultado AS id;
END //

CREATE PROCEDURE sp_eliminar_carrera(
  IN p_id INT
)
BEGIN
  DECLARE v_alumnos INT DEFAULT 0;

  SELECT COUNT(*) INTO v_alumnos
  FROM alumnos
  WHERE carrera_id = p_id;

  IF v_alumnos > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No puedes eliminar esta carrera: tiene alumnos asignados.';
  END IF;

  DELETE FROM carreras WHERE id = p_id;
END //

-- ----------------------------------------------------------------------------
-- 7. Disparadores (Triggers) de auditoria automatica sobre alumnos
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_alumnos_after_insert
AFTER INSERT ON alumnos
FOR EACH ROW
BEGIN
  INSERT INTO bitacora_alumnos (alumno_id, matricula, accion, detalle)
  VALUES (
    NEW.id,
    NEW.matricula,
    'INSERT',
    CONCAT('Alta de alumno: ', NEW.nombre, ' (Carrera ID: ', NEW.carrera_id, ')')
  );
END //

CREATE TRIGGER trg_alumnos_after_update
AFTER UPDATE ON alumnos
FOR EACH ROW
BEGIN
  INSERT INTO bitacora_alumnos (alumno_id, matricula, accion, detalle)
  VALUES (
    NEW.id,
    NEW.matricula,
    'UPDATE',
    CONCAT('Actualización de alumno: ', NEW.nombre, ' (Carrera ID: ', NEW.carrera_id, ')')
  );
END //

CREATE TRIGGER trg_alumnos_after_delete
AFTER DELETE ON alumnos
FOR EACH ROW
BEGIN
  INSERT INTO bitacora_alumnos (alumno_id, matricula, accion, detalle)
  VALUES (
    OLD.id,
    OLD.matricula,
    'DELETE',
    CONCAT('Baja de alumno: ', OLD.nombre)
  );
END //

DELIMITER ;
