<?php
declare(strict_types=1);

// Evita que advertencias HTML rompan las respuestas JSON
ini_set('display_errors', '0');
error_reporting(E_ALL);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

/**
 * Envía una respuesta JSON estandarizada y finaliza la ejecución.
 */
function responderJson(array $datos, int $codigoHttp = 200): void
{
    if (!headers_sent()) {
        http_response_code($codigoHttp);
        header('Content-Type: application/json; charset=utf-8');
        header('X-Content-Type-Options: nosniff');
    }
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Verifica que exista una sesión de usuario activa en el servidor.
 */
function requerirSesionApi(): void
{
    if (empty($_SESSION['usuario_id']) || empty($_SESSION['usuario'])) {
        responderJson([
            'ok'      => false,
            'mensaje' => 'Sesión no válida o expirada. Inicia sesión nuevamente.',
        ], 401);
    }
}

/**
 * Verifica cabecera AJAX en peticiones que modifican estado (protección básica CSRF).
 */
function verificarPeticionAjax(): void
{
    $cabecera = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
    if (strcasecmp($cabecera, 'XMLHttpRequest') !== 0) {
        responderJson([
            'ok'      => false,
            'mensaje' => 'Solicitud no autorizada.',
        ], 403);
    }
}

/**
 * Limpia cadenas de texto recibidas desde el cliente.
 */
function limpiarTexto(?string $valor): string
{
    return trim((string)($valor ?? ''));
}
