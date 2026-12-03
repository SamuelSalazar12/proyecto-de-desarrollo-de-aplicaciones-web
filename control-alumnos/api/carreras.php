<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/sesion.php';
require_once __DIR__ . '/../config/database.php';

requerirSesionApi();

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = obtenerConexion();

    // GET: Listar y buscar carreras
    if ($metodo === 'GET') {
        $q = limpiarTexto($_GET['q'] ?? '');
        if ($q !== '') {
            $like = '%' . $q . '%';
            $stmt = $pdo->prepare('SELECT id, clave, nombre FROM carreras WHERE clave LIKE ? OR nombre LIKE ? ORDER BY nombre ASC');
            $stmt->execute([$like, $like]);
        } else {
            $stmt = $pdo->query('SELECT id, clave, nombre FROM carreras ORDER BY nombre ASC');
        }
        responderJson([
            'ok'    => true,
            'datos' => $stmt->fetchAll(),
        ]);
    }

    verificarPeticionAjax();

    // POST: Crear o actualizar carrera
    if ($metodo === 'POST') {
        $entrada = json_decode(file_get_contents('php://input'), true) ?? [];
        $id     = isset($entrada['id']) ? (int)$entrada['id'] : 0;
        $clave  = strtoupper(limpiarTexto($entrada['clave'] ?? ''));
        $nombre = limpiarTexto($entrada['nombre'] ?? '');

        if (!preg_match('/^[A-Za-z]{2,6}$/', $clave)) {
            responderJson(['ok' => false, 'campo' => 'clave', 'mensaje' => 'Usa de 2 a 6 letras.'], 400);
        }
        if (mb_strlen($nombre) < 5 || mb_strlen($nombre) > 120) {
            responderJson(['ok' => false, 'campo' => 'nombre', 'mensaje' => 'Mínimo 5 caracteres.'], 400);
        }

        // Validar clave duplicada
        $stmtDup = $pdo->prepare('SELECT COUNT(*) FROM carreras WHERE clave = ? AND id <> ?');
        $stmtDup->execute([$clave, $id]);
        if ((int)$stmtDup->fetchColumn() > 0) {
            responderJson(['ok' => false, 'campo' => 'clave', 'mensaje' => 'Esa clave ya existe.'], 409);
        }

        if ($id > 0) {
            $stmt = $pdo->prepare('UPDATE carreras SET clave = ?, nombre = ? WHERE id = ?');
            $stmt->execute([$clave, $nombre, $id]);
            responderJson(['ok' => true, 'mensaje' => 'Carrera actualizada correctamente.']);
        } else {
            $stmt = $pdo->prepare('INSERT INTO carreras (clave, nombre) VALUES (?, ?)');
            $stmt->execute([$clave, $nombre]);
            responderJson(['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'mensaje' => 'Carrera registrada correctamente.'], 201);
        }
    }

    // DELETE: Eliminar carrera mediante procedimiento almacenado (valida integridad)
    if ($metodo === 'DELETE') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if ($id <= 0) {
            responderJson(['ok' => false, 'mensaje' => 'ID de carrera no válido.'], 400);
        }

        $stmt = $pdo->prepare('CALL sp_eliminar_carrera(?)');
        $stmt->execute([$id]);
        $stmt->closeCursor();

        responderJson(['ok' => true, 'mensaje' => 'Carrera eliminada correctamente.']);
    }

    responderJson(['ok' => false, 'mensaje' => 'Método HTTP no permitido.'], 405);
} catch (PDOException $e) {
    // Captura error personalizado SQLSTATE 45000 del procedimiento almacenado
    if ($e->getCode() === '45000' || str_contains($e->getMessage(), '1644')) {
        responderJson([
            'ok'      => false,
            'mensaje' => 'No puedes eliminar esta carrera: tiene alumnos asignados.',
        ], 409);
    }
    responderJson([
        'ok'      => false,
        'mensaje' => 'Error al procesar la operación en carreras.',
    ], 500);
}
