# Sistema CRUD Control Escolar (HTML, CSS, JavaScript, PHP + MySQL)

Aplicación Web completa para la administración de **Alumnos** y **Carreras**, desarrollada sobre arquitectura cliente-servidor con API REST en JSON (`fetch`), sesiones de PHP, MySQL con vistas, procedimientos almacenados y disparadores.

## Instalación y ejecución en XAMPP

1. Copia la carpeta `control-escolar` dentro de `C:\xampp\htdocs\`.
2. Abre el panel de control de **XAMPP** e inicia **Apache** y **MySQL**.
3. Ingresa a `http://localhost/phpmyadmin`.
4. Ve a la pestaña **Importar**, selecciona el archivo `control_escolar.sql` (incluido tanto en la raíz del `.zip` como en `control-escolar/sql/control_escolar.sql`) y haz clic en **Importar**.
5. Abre en tu navegador: `http://localhost/control-escolar/`
6. Inicia sesión con las credenciales predeterminadas:
   - **Usuario:** `admin`
   - **Contraseña:** `1234`

## Funcionalidades implementadas

- **Manejo de sesiones de usuario:** Validación en servidor con `$_SESSION`, regeneración de ID (`session_regenerate_id(true)`) y cierre de sesión limpio.
- **Protección contra ataques básicos:**
  - Consultas preparadas nativas (`PDO`) contra inyección SQL.
  - Sanitización de entradas/salidas (`esc()`, `htmlspecialchars()`) contra XSS.
  - Contraseñas cifradas con `password_hash()` (bcrypt).
  - Validación real de tipo MIME (`finfo_file`), renombrado seguro y `.htaccess` en `uploads/` para impedir ejecución de scripts.
  - Validación de cabecera AJAX (`X-Requested-With`) contra CSRF básico.
- **Catálogos vinculados con búsqueda:** Administración de `carreras` y `alumnos` relacionados por llave foránea (`carrera_id -> carreras.id`), con búsqueda en tiempo real y filtro por carrera.
- **Objetos avanzados de MySQL:**
  - **Vista (`VIEW`):** `vista_alumnos_detalle` utilizada en las consultas del listado de alumnos.
  - **Procedimientos almacenados (`STORED PROCEDURES`):** `sp_guardar_alumno` y `sp_eliminar_carrera`.
  - **Disparadores (`TRIGGERS`):** `trg_alumnos_after_insert`, `trg_alumnos_after_update` y `trg_alumnos_after_delete` registrando auditoría en `bitacora_alumnos`.
- **Cookies y LocalStorage:** Persistencia del último usuario en cookie (`ultimoUsuario`) y preferencias de filtro/búsqueda en `localStorage`.
- **Subida y descarga de archivos:** Carga de fotografías JPG/PNG (máx. 500 KB) en `uploads/` y exportación de registros en **CSV** y **XML** desde el servidor.
- **Funcionalidades adicionales:** Zona **Drag & Drop** para arrastrar fotografías, generación de archivos **XML** con `DOMDocument` y arquitectura modular orientada a objetos en JavaScript (`ApiService`, `PreferenciasStorage`).
