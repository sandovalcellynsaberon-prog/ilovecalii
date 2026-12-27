<?php
/**
 * Our Sky — photo upload endpoint
 *
 * Deliberately standalone: it does NOT require or modify config.php,
 * albums.php, memories.php, or schema.sql. It only saves an uploaded
 * file to /api/uploads and returns its URL. That URL is then stored
 * exactly like a pasted image URL used to be — in the existing
 * `images.url` / `memories.image_url` / `albums.cover_image` columns,
 * which already accept any string, so no schema change is needed.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'No photo was uploaded, or the upload failed.']);
    exit;
}

$file = $_FILES['photo'];

$maxBytes = 10 * 1024 * 1024; // 10 MB
if ($file['size'] > $maxBytes) {
    http_response_code(400);
    echo json_encode(['error' => 'That photo is larger than 10 MB.']);
    exit;
}

// Verify the real file content, not just the filename/extension.
$allowed = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/gif'  => 'gif',
    'image/webp' => 'webp',
];

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime  = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!isset($allowed[$mime])) {
    http_response_code(400);
    echo json_encode(['error' => 'Only JPG, PNG, GIF, and WEBP photos are allowed.']);
    exit;
}

$uploadDir = __DIR__ . '/uploads';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$filename    = bin2hex(random_bytes(16)) . '.' . $allowed[$mime];
$destination = $uploadDir . '/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $destination)) {
    http_response_code(500);
    echo json_encode(['error' => 'Could not save the uploaded photo.']);
    exit;
}

// Relative URL — works whether the site lives at the domain root or in a subfolder.
echo json_encode(['url' => 'uploads/' . $filename]);