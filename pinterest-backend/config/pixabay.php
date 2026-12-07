<?php

declare(strict_types=1);

/**
 * Server-side Pixabay configuration & local image caching.
 * Keep the API key in PHP; do not place it in React/Vite code.
 */
define("PIXABAY_API_KEY", "59010595-c21fd8d69529faf53cac95897");

function pixabay_is_configured(): bool
{
    return defined("PIXABAY_API_KEY") && trim(PIXABAY_API_KEY) !== "";
}

function pin_uploads_dir(): string
{
    $dir = __DIR__ . "/../uploads/pins";
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    return $dir;
}

function pin_uploads_base_url(): string
{
    $scheme = (!empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off") ? "https" : "http";
    $host = $_SERVER["HTTP_HOST"] ?? "localhost";
    return "{$scheme}://{$host}/pinterest-backend/uploads/pins";
}

function http_get_bytes(string $url): ?string
{
    $raw = false;

    if (function_exists("curl_init")) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => 0,
            CURLOPT_HTTPHEADER => [
                "User-Agent: PINSPIRE-Studio/2.0"
            ]
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($response !== false && $status >= 200 && $status < 300 && strlen($response) > 200) {
            $raw = $response;
        }
    }

    if ($raw === false && ini_get("allow_url_fopen")) {
        $context = stream_context_create([
            "http" => [
                "method" => "GET",
                "timeout" => 12,
                "header" => "User-Agent: PINSPIRE-Studio/2.0\r\n"
            ],
            "ssl" => [
                "verify_peer" => false,
                "verify_peer_name" => false
            ]
        ]);
        $response = @file_get_contents($url, false, $context);
        if ($response !== false && strlen($response) > 200) {
            $raw = $response;
        }
    }

    return $raw !== false ? $raw : null;
}

function download_image_locally(string $url, string $destPath): bool
{
    if (is_file($destPath) && filesize($destPath) > 200) {
        return true;
    }
    $bytes = http_get_bytes($url);
    if ($bytes === null) {
        return false;
    }
    return @file_put_contents($destPath, $bytes) !== false;
}

function fetch_pixabay_photo_by_id(string $externalId): ?array
{
    if (!pixabay_is_configured() || $externalId === "") {
        return null;
    }

    $endpoint = "https://pixabay.com/api/?" . http_build_query([
        "key" => PIXABAY_API_KEY,
        "id" => $externalId,
    ]);

    $raw = http_get_bytes($endpoint);
    if ($raw === null) {
        return null;
    }

    $decoded = json_decode($raw, true);
    $hits = $decoded["hits"] ?? [];
    return is_array($hits) && isset($hits[0]) ? $hits[0] : null;
}

/** Fetch one provider page. Returns an empty array on provider/network errors. */
function fetch_pixabay_photos(string $query, int $perPage = 15, int $page = 1): array
{
    if (!pixabay_is_configured()) {
        return [];
    }

    $params = [
        "key" => PIXABAY_API_KEY,
        "image_type" => "photo",
        "safesearch" => "true",
        "per_page" => min(50, max(3, $perPage)),
        "page" => max(1, $page),
    ];

    if ($query !== "") {
        $params["q"] = $query;
    } else {
        $params["order"] = "popular";
    }

    $endpoint = "https://pixabay.com/api/?" . http_build_query($params);
    $raw = http_get_bytes($endpoint);
    if ($raw === null) {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded["hits"] ?? null) ? $decoded["hits"] : [];
}

/**
 * Import external photos into MySQL once and cache them locally in uploads/pins/
 * so URLs never expire after 24 hours.
 */
function ingest_pixabay_photos(
    PDO $pdo,
    int $userId,
    string $query,
    int $count = 15,
    int $page = 1,
    ?int $categoryId = null
): int {
    $photos = fetch_pixabay_photos($query, $count, $page);
    if ($photos === []) {
        return 0;
    }

    if ($categoryId === null && $query !== "") {
        $categoryStmt = $pdo->query("SELECT CategoryID, CategoryName FROM Categories");
        $lowerQuery = strtolower($query);
        foreach ($categoryStmt->fetchAll() as $category) {
            $categoryName = strtolower(trim((string) $category["CategoryName"]));
            if ($categoryName !== "" && str_contains($lowerQuery, $categoryName)) {
                $categoryId = (int) $category["CategoryID"];
                break;
            }
        }
    }

    $checkStmt = $pdo->prepare("
        SELECT PinID
        FROM Pins
        WHERE MediaURL = ?
           OR (SourceProvider = 'pixabay' AND ExternalID = ?)
        LIMIT 1
    ");

    $insertStmt = $pdo->prepare("
        INSERT INTO Pins
            (CreatorUserID, Title, Description, MediaURL, IsActive,
             SourceProvider, ExternalID, AttributionName, AttributionURL)
        VALUES (?, ?, ?, ?, 1, 'pixabay', ?, ?, ?)
    ");

    $categoryLinkStmt = $pdo->prepare("
        INSERT IGNORE INTO PinCategories (PinID, CategoryID)
        VALUES (?, ?)
    ");

    $uploadsDir = pin_uploads_dir();
    $uploadsBaseUrl = pin_uploads_base_url();

    $inserted = 0;
    $pdo->beginTransaction();

    try {
        foreach ($photos as $photo) {
            $remoteUrl = (string) ($photo["webformatURL"] ?? $photo["largeImageURL"] ?? "");
            $externalId = (string) ($photo["id"] ?? "");
            if ($remoteUrl === "" || $externalId === "") {
                continue;
            }

            $localFile = "pixabay_{$externalId}.jpg";
            $localPath = "{$uploadsDir}/{$localFile}";
            $localUrl = "{$uploadsBaseUrl}/{$localFile}";

            $checkStmt->execute([$localUrl, $externalId]);
            if ($checkStmt->fetch()) {
                continue;
            }

            $mediaUrl = download_image_locally($remoteUrl, $localPath)
                ? $localUrl
                : $remoteUrl;

            $tags = trim((string) ($photo["tags"] ?? ""));
            $photographer = trim((string) ($photo["user"] ?? "Pixabay contributor"));
            $tagParts = array_filter(array_map("trim", explode(",", $tags)));
            $title = $tagParts !== []
                ? ucwords(implode(" ", array_slice($tagParts, 0, 3)))
                : ($query !== "" ? ucfirst($query) . " inspiration" : "Community visual discovery");
            $title = function_exists("mb_substr") ? mb_substr($title, 0, 120) : substr($title, 0, 120);

            $description = $tags !== "" ? $tags : "Community image discovered through Pixabay";
            $description = function_exists("mb_substr") ? mb_substr($description, 0, 240) : substr($description, 0, 240);
            $attributionUrl = (string) ($photo["pageURL"] ?? "");

            $insertStmt->execute([
                $userId,
                $title,
                $description,
                $mediaUrl,
                $externalId,
                $photographer,
                $attributionUrl
            ]);

            $newPinId = (int) $pdo->lastInsertId();
            if ($newPinId > 0 && $categoryId !== null) {
                $categoryLinkStmt->execute([$newPinId, $categoryId]);
            }
            $inserted++;
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        return 0;
    }

    return $inserted;
}
