<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/sesion.php';
require_once __DIR__ . '/../config/database.php';

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$accion = $_GET['accion'] ?? '';

try {
    if ($metodo === 'GET' && $accion === 'verificar') {
        $autenticado = !empty($_SESSION['usuario_id']) && !empty($_SESSION['usuario']);
        responderJson([
            'ok'          => true,
            'autenticado' => $autenticado,
            'usuario'     => $autenticado ? $_SESSION['usuario'] : null,
            'nombre'      => $autenticado ? ($_SESSION['nombre_completo'] ?? $_SESSION['usuario']) : null,
        ]);
    }

    if ($metodo === 'POST' && $accion === 'login') {
        verificarPeticionAjax();
        $entrada = json_decode(file_get_contents('php://input'), true) ?? [];
        $usuario = limpiarTexto($entrada['usuario'] ?? '');
        $clave   = (string)($entrada['clave'] ?? '');
        $recordar = !empty($entrada['recordar']);

        if ($usuario === '' || $clave === '') {
            responderJson([
                'ok'      => false,
                'mensaje' => 'Debes ingresar usuario y contraseña.',
            ], 400);
        }

        $pdo = obtenerConexion();
        $stmt = $pdo->prepare('SELECT id, usuario, password_hash, nombre_completo FROM usuarios WHERE usuario = ? LIMIT 1');
        $stmt->execute([$usuario]);
        $fila = $stmt->fetch();

        if (!$fila || !password_verify($clave, $fila['password_hash'])) {
            responderJson([
                'ok'      => false,
                'mensaje' => 'Usuario o contraseña incorrectos.',
            ], 401);
        }

        // Previene fijación de sesión
        session_regenerate_id(true);
        $_SESSION['usuario_id']      = (int)$fila['id'];
        $_SESSION['usuario']         = $fila['usuario'];
        $_SESSION['nombre_completo'] = $fila['nombre_completo'];

        // Cookie del lado del servidor para recordar usuario (30 días)
        if ($recordar) {
            setcookie('ultimoUsuario', $fila['usuario'], [
                'expires'  => time() + 30 * 86400,
                'path'     => '/',
                'samesite' => 'Lax',
            ]);
        } else {
            setcookie('ultimoUsuario', '', [
                'expires'  => time() - 3600,
                'path'     => '/',
                'samesite' => 'Lax',
            ]);
        }

        responderJson([
            'ok'      => true,
            'mensaje' => 'Inicio de sesión correcto.',
            'usuario' => $fila['usuario'],
            'nombre'  => $fila['nombre_completo'],
        ]);
    }

    if ($metodo === 'POST' && $accion === 'logout') {
        verificarPeticionAjax();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();

        responderJson([
            'ok'      => true,
            'mensaje' => 'Sesión cerrada.',
        ]);
    }

    responderJson(['ok' => false, 'mensaje' => 'Acción no soportada.'], 405);
} catch (PDOException $e) {
    responderJson([
        'ok'      => false,
        'mensaje' => 'Error de conexión con la base de datos. Verifica que MySQL esté activo y hayas importado control_escolar.sql.',
    ], 500);
}
