<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/sesion.php';
require_once __DIR__ . '/../config/database.php';

requerirSesionApi();

$formato = strtolower(limpiarTexto($_GET['formato'] ?? 'csv'));

try {
    $pdo = obtenerConexion();
    $stmt = $pdo->query('SELECT id, matricula, nombre, correo, carrera_clave, carrera_nombre, creado_en FROM vista_alumnos_detalle ORDER BY matricula ASC');
    $alumnos = $stmt->fetchAll();

    if ($formato === 'xml') {
        $dom = new DOMDocument('1.0', 'UTF-8');
        $dom->formatOutput = true;

        $raiz = $dom->createElement('control_escolar');
        $raiz->setAttribute('generado_en', date('c'));
        $raiz->setAttribute('total_alumnos', (string)count($alumnos));
        $dom->appendChild($raiz);

        foreach ($alumnos as $a) {
            $nodo = $dom->createElement('alumno');
            $nodo->setAttribute('id', (string)$a['id']);
            $nodo->setAttribute('matricula', (string)$a['matricula']);

            $nodo->appendChild($dom->createElement('nombre', htmlspecialchars((string)$a['nombre'], ENT_XML1, 'UTF-8')));
            $nodo->appendChild($dom->createElement('correo', htmlspecialchars((string)$a['correo'], ENT_XML1, 'UTF-8')));

            $carrera = $dom->createElement('carrera', htmlspecialchars((string)$a['carrera_nombre'], ENT_XML1, 'UTF-8'));
            $carrera->setAttribute('clave', (string)$a['carrera_clave']);
            $nodo->appendChild($carrera);

            $raiz->appendChild($nodo);
        }

        header('Content-Type: application/xml; charset=utf-8');
        header('Content-Disposition: attachment; filename="alumnos.xml"');
        echo $dom->saveXML();
        exit;
    }

    // Por defecto: descarga en formato CSV con BOM UTF-8
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="alumnos.csv"');

    $salida = fopen('php://output', 'w');
    fwrite($salida, "ï»¿");
    fputcsv($salida, ['Matrícula', 'Nombre', 'Correo', 'Clave Carrera', 'Carrera']);

    foreach ($alumnos as $a) {
        fputcsv($salida, [
            $a['matricula'],
            $a['nombre'],
            $a['correo'],
            $a['carrera_clave'],
            $a['carrera_nombre'],
        ]);
    }
    fclose($salida);
    exit;
} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'No se pudo generar el archivo de exportación.';
    exit;
}
