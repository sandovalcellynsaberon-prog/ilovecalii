<?php
require __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Return every album with its images nested inside
    $albums = $pdo->query('SELECT * FROM albums ORDER BY created_at DESC, id DESC')->fetchAll();

    $imagesStmt = $pdo->prepare('SELECT * FROM images WHERE album_id = ? ORDER BY created_at ASC');
    foreach ($albums as &$album) {
        $imagesStmt->execute([$album['id']]);
        $album['images'] = $imagesStmt->fetchAll();
    }
    echo json_encode($albums);
    exit;
}

if ($method === 'POST') {
    $body = json_body();

    // Add an image to an existing album
    if (($body['action'] ?? '') === 'add_image') {
        $albumId = $body['album_id'] ?? null;
        $url     = trim($body['url'] ?? '');
        $caption = trim($body['caption'] ?? '');
        if (!$albumId || !$url) {
            http_response_code(400);
            echo json_encode(['error' => 'album_id and url are required']);
            exit;
        }
        $stmt = $pdo->prepare('INSERT INTO images (album_id, url, caption) VALUES (?, ?, ?)');
        $stmt->execute([$albumId, $url, $caption]);

        // If the album has no cover yet, use this image as the cover
        $pdo->prepare('UPDATE albums SET cover_image = ? WHERE id = ? AND (cover_image IS NULL OR cover_image = "")')
            ->execute([$url, $albumId]);

        echo json_encode(['id' => $pdo->lastInsertId(), 'album_id' => $albumId, 'url' => $url, 'caption' => $caption]);
        exit;
    }

    // Otherwise, create a new album
    $title       = trim($body['title'] ?? '');
    $description = trim($body['description'] ?? '');
    $cover       = trim($body['cover_image'] ?? '');
    if (!$title) {
        http_response_code(400);
        echo json_encode(['error' => 'title is required']);
        exit;
    }
    $stmt = $pdo->prepare('INSERT INTO albums (title, description, cover_image) VALUES (?, ?, ?)');
    $stmt->execute([$title, $description, $cover]);

    echo json_encode([
        'id' => $pdo->lastInsertId(),
        'title' => $title,
        'description' => $description,
        'cover_image' => $cover,
        'created_at' => date('Y-m-d'),
        'images' => []
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);