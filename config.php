<?php
/**
 * Our Sky — database connection
 * Fill in your real credentials below (or, better, load them from
 * environment variables so they never end up in source control).
 */

$DB_HOST = getenv('OURSKY_DB_HOST') ?: '127.0.0.1';
$DB_NAME = getenv('OURSKY_DB_NAME') ?: 'our_sky';
$DB_USER = getenv('OURSKY_DB_USER') ?: 'root';
$DB_PASS = getenv('OURSKY_DB_PASS') ?: '';
$DB_PORT = getenv('OURSKY_DB_PORT') ?: '3306';

try {
    $pdo = new PDO(
        "mysql:host={$DB_HOST};port={$DB_PORT};dbname={$DB_NAME};charset=utf8mb4",
        $DB_USER,
        $DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Database connection failed. Check api/config.php credentials.']);
    exit;
}

// Shared headers for every API endpoint
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function json_body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}