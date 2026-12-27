<?php
require __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $memories = $pdo->query('SELECT * FROM memories ORDER BY memory_date DESC, id DESC')->fetchAll();
    echo json_encode($memories);
    exit;
}

if ($method === 'POST') {
    $body = json_body();

    $title      = trim($body['title'] ?? '');
    $note       = trim($body['note'] ?? '');
    $date       = trim($body['memory_date'] ?? '');
    $albumId    = $body['album_id'] ?? null;
    $imageUrl   = trim($body['image_url'] ?? '');

    if (!$title || !$note || !$date) {
        http_response_code(400);
        echo json_encode(['error' => 'title, note and memory_date are required']);
        exit;
    }

    $stmt = $pdo->prepare(
        'INSERT INTO memories (title, note, memory_date, album_id, image_url) VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$title, $note, $date, $albumId ?: null, $imageUrl ?: null]);

    echo json_encode([
        'id' => $pdo->lastInsertId(),
        'title' => $title,
        'note' => $note,
        'memory_date' => $date,
        'album_id' => $albumId,
        'image_url' => $imageUrl
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);