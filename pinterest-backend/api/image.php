<?php

declare(strict_types=1);

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../config/pixabay.php";

$pinId = filter_input(INPUT_GET, "pin_id", FILTER_VALIDATE_INT);
if (!$pinId || $pinId <= 0) {
    http_response_code(400);
    exit;
}

$uploadsDir = pin_uploads_dir();
$uploadsBaseUrl = pin_uploads_base_url();
$cachedPath = "{$uploadsDir}/pin_{$pinId}.jpg";

function serve_jpeg_file(string $path): void {
    header("Content-Type: image/jpeg");
    header("Cache-Control: public, max-age=86400");
    header("Content-Length: " . (string) filesize($path));
    readfile($path);
    exit;
}

if (is_file($cachedPath) && filesize($cachedPath) > 200) {
    serve_jpeg_file($cachedPath);
}

$stmt = $pdo->prepare("
    SELECT PinID, Title, MediaURL, SourceProvider, ExternalID
    FROM Pins
    WHERE PinID = ?
    LIMIT 1
");
$stmt->execute([$pinId]);
$pin = $stmt->fetch();

if (!$pin) {
    http_response_code(404);
    exit;
}

$mediaUrl = (string) ($pin["MediaURL"] ?? "");
$externalId = trim((string) ($pin["ExternalID"] ?? ""));

// 1. Try existing MediaURL first (works for valid external URLs)
if ($mediaUrl !== "" && download_image_locally($mediaUrl, $cachedPath)) {
    $localUrl = "{$uploadsBaseUrl}/pin_{$pinId}.jpg";
    $upd = $pdo->prepare("UPDATE Pins SET MediaURL = ? WHERE PinID = ?");
    $upd->execute([$localUrl, $pinId]);
    serve_jpeg_file($cachedPath);
}

// 2. Refresh expired Pixabay URL by ExternalID, or search Pixabay by Title
if (pixabay_is_configured()) {
    $hit = null;
    if ($externalId !== "") {
        $hit = fetch_pixabay_photo_by_id($externalId);
    }
    if ($hit === null) {
        $words = preg_split('/\s+/', trim((string) $pin["Title"]));
        $query = implode(" ", array_slice($words ?: [], 0, 3));
        $hits = fetch_pixabay_photos($query, 3, 1);
        $hit = $hits[0] ?? null;
    }

    if ($hit !== null) {
        $freshUrl = (string) ($hit["webformatURL"] ?? $hit["largeImageURL"] ?? "");
        if ($freshUrl !== "" && download_image_locally($freshUrl, $cachedPath)) {
            $localUrl = "{$uploadsBaseUrl}/pin_{$pinId}.jpg";
            $upd = $pdo->prepare("UPDATE Pins SET MediaURL = ? WHERE PinID = ?");
            $upd->execute([$localUrl, $pinId]);
            serve_jpeg_file($cachedPath);
        }
    }
}

http_response_code(404);
