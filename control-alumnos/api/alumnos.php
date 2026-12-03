<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/sesion.php';
require_once __DIR__ . '/../config/database.php';

requerirSesionApi();

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$dirUploads = __DIR__ . '/../uploads';

/**
 * Elimina de disco una fotografía anterior si pertenece a la carpeta uploads/.
 */
function eliminarFotoAnterior(string $rutaRelativa): void
{
    if ($rutaRelativa === '' || !str_starts_with($rutaRelativa, 'uploads/')) {
        return;
    }
    $nombreArchivo = basename($rutaRelativa);
    $rutaCompleta = __DIR__ . '/../uploads/' . $nombreArchivo;
    if (is_file($rutaCompleta)) {
        @unlink($rutaCompleta);
    }
}

try {
    $pdo = obtenerConexion();

    // GET: Consultar alumnos desde la VISTA vista_alumnos_detalle con búsqueda y filtro
    if ($metodo === 'GET') {
        $q         = limpiarTexto($_GET['q'] ?? '');
        $carreraId = isset($_GET['carrera_id']) && $_GET['carrera_id'] !== '' ? (int)$_GET['carrera_id'] : 0;

        $sql = 'SELECT id, matricula, nombre, correo, carrera_id, carrera_clave, carrera_nombre, foto
                FROM vista_alumnos_detalle
                WHERE 1=1';
        $params = [];

        if ($q !== '') {
            $sql .= ' AND (matricula LIKE ? OR nombre LIKE ? OR correo LIKE ?)';
            $like = '%' . $q . '%';
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
        }

        if ($carreraId > 0) {
            $sql .= ' AND carrera_id = ?';
            $params[] = $carreraId;
        }

        $sql .= ' ORDER BY id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        responderJson([
            'ok'    => true,
            'datos' => $stmt->fetchAll(),
        ]);
    }

    verificarPeticionAjax();

    // POST: Alta o edición de alumno (soporta FormData con archivo de imagen)
    if ($metodo === 'POST') {
        $id         = isset($_POST['id']) && $_POST['id'] !== '' ? (int)$_POST['id'] : 0;
        $matricula  = strtoupper(limpiarTexto($_POST['matricula'] ?? ''));
        $nombre     = limpiarTexto($_POST['nombre'] ?? '');
        $correo     = limpiarTexto($_POST['correo'] ?? '');
        $carreraId  = isset($_POST['carrera_id']) ? (int)$_POST['carrera_id'] : 0;
        $fotoActual = limpiarTexto($_POST['foto_actual'] ?? '');

        if (!preg_match('/^[A-Za-z]\d{7}$/', $matricula)) {
            responderJson(['ok' => false, 'campo' => 'matricula', 'mensaje' => 'Formato: una letra y 7 números (A2024001).'], 400);
        }
        if (mb_strlen($nombre) < 5 || mb_strlen($nombre) > 120) {
            responderJson(['ok' => false, 'campo' => 'nombre', 'mensaje' => 'Escribe el nombre completo.'], 400);
        }
        if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            responderJson(['ok' => false, 'campo' => 'correo', 'mensaje' => 'Correo no válido.'], 400);
        }
        if ($carreraId <= 0) {
            responderJson(['ok' => false, 'campo' => 'carreraId', 'mensaje' => 'Elige una carrera.'], 400);
        }

        // Obtener foto previa registrada en BD si se está editando
        $fotoPreviaDb = '';
        if ($id > 0) {
            $stmtPrev = $pdo->prepare('SELECT foto FROM alumnos WHERE id = ? LIMIT 1');
            $stmtPrev->execute([$id]);
            $fotoPreviaDb = (string)($stmtPrev->fetchColumn() ?: '');
        }

        // Evitar rutas manipuladas (Path Traversal)
        if ($fotoActual !== '' && $fotoActual !== $fotoPreviaDb) {
            $fotoActual = $fotoPreviaDb;
        }

        $rutaFotoFinal = $fotoActual;

        // Procesar subida de fotografía si se envió un archivo
        if (isset($_FILES['foto']) && ($_FILES['foto']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $archivo = $_FILES['foto'];

            if ($archivo['error'] !== UPLOAD_ERR_OK) {
                responderJson(['ok' => false, 'campo' => 'foto', 'mensaje' => 'Error al subir la fotografía.'], 400);
            }
            if ($archivo['size'] > 500 * 1024) {
                responderJson(['ok' => false, 'campo' => 'foto', 'mensaje' => 'Solo JPG o PNG de máximo 500 KB.'], 400);
            }

            // Validar MIME real del contenido binario
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $mime = finfo_file($finfo, $archivo['tmp_name']);
            finfo_close($finfo);

            $extensiones = [
                'image/jpeg' => 'jpg',
                'image/png'  => 'png',
            ];
            if (!isset($extensiones[$mime])) {
                responderJson(['ok' => false, 'campo' => 'foto', 'mensaje' => 'Formato no permitido. Usa JPG o PNG.'], 400);
            }

            if (!is_dir($dirUploads)) {
                mkdir($dirUploads, 0755, true);
            }

            $nombreSeguro = 'alumno_' . bin2hex(random_bytes(12)) . '.' . $extensiones[$mime];
            $destino = $dirUploads . '/' . $nombreSeguro;

            if (!move_uploaded_file($archivo['tmp_name'], $destino)) {
                responderJson(['ok' => false, 'campo' => 'foto', 'mensaje' => 'No se pudo guardar la imagen en el servidor.'], 500);
            }

            // Borrar foto anterior si existía
            if ($fotoPreviaDb !== '') {
                eliminarFotoAnterior($fotoPreviaDb);
            }
            $rutaFotoFinal = 'uploads/' . $nombreSeguro;
        } elseif ($id > 0 && $fotoPreviaDb !== '' && $rutaFotoFinal === '') {
            // El usuario quitó la foto existente
            eliminarFotoAnterior($fotoPreviaDb);
        }

        // Ejecutar procedimiento almacenado sp_guardar_alumno (dispara los triggers de auditoría)
        $stmt = $pdo->prepare('CALL sp_guardar_alumno(?, ?, ?, ?, ?, ?)');
        $stmt->execute([$id, $matricula, $nombre, $correo, $carreraId, $rutaFotoFinal]);
        $res = $stmt->fetch();
        $stmt->closeCursor();

        responderJson([
            'ok'      => true,
            'id'      => (int)($res['id'] ?? $id),
            'mensaje' => $id > 0 ? 'Alumno actualizado correctamente.' : 'Alumno registrado correctamente.',
        ], $id > 0 ? 200 : 201);
    }

    // DELETE: Eliminar alumno y su archivo de fotografía
    if ($metodo === 'DELETE') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if ($id <= 0) {
            responderJson(['ok' => false, 'mensaje' => 'ID de alumno no válido.'], 400);
        }

        $stmtFoto = $pdo->prepare('SELECT foto FROM alumnos WHERE id = ? LIMIT 1');
        $stmtFoto->execute([$id]);
        $foto = (string)($stmtFoto->fetchColumn() ?: '');

        $stmtDel = $pdo->prepare('DELETE FROM alumnos WHERE id = ?');
        $stmtDel->execute([$id]);

        if ($foto !== '') {
            eliminarFotoAnterior($foto);
        }

        responderJson(['ok' => true, 'mensaje' => 'Alumno eliminado correctamente.']);
    }

    responderJson(['ok' => false, 'mensaje' => 'Método HTTP no permitido.'], 405);
} catch (PDOException $e) {
    if ($e->getCode() === '45000' || str_contains($e->getMessage(), '1644')) {
        responderJson([
            'ok'      => false,
            'campo'   => 'matricula',
            'mensaje' => 'Esa matrícula ya está registrada.',
        ], 409);
    }
    responderJson([
        'ok'      => false,
        'mensaje' => 'Error al procesar la operación en alumnos.',
    ], 500);
}
