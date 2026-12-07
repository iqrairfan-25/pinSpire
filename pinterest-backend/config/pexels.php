<?php

declare(strict_types=1);

/**
 * Paste your free Pexels API key below (get one at https://www.pexels.com/api/).
 * When left empty, the backend safely uses local MySQL search & pins only.
 */
define("PEXELS_API_KEY", "PASTE_YOUR_PEXELS_API_KEY_HERE");

function pexels_is_configured(): bool {
    return defined("PEXELS_API_KEY")
        && PEXELS_API_KEY !== ""
        && PEXELS_API_KEY !== "PASTE_YOUR_PEXELS_API_KEY_HERE"
        && function_exists("curl_init");
}

function fetch_pexels_photos(string $query, int $perPage = 12, int $page = 1): array {
    if (!pexels_is_configured()) {
        return [];
    }

    $endpoint = $query !== ""
        ? "https://api.pexels.com/v1/search?query=" . urlencode($query) . "&per_page={$perPage}&page={$page}"
        : "https://api.pexels.com/v1/curated?per_page={$perPage}&page={$page}";

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => [
            "Authorization: " . PEXELS_API_KEY,
            "Accept: application/json"
        ]
    ]);

    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw === false || $status < 200 || $status >= 300) {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded["photos"] ?? null) ? $decoded["photos"] : [];
}

function ingest_pexels_photos(
    PDO $pdo,
    int $userId,
    string $query,
    int $count = 12,
    int $page = 1,
    ?int $categoryId = null
): int {
    $photos = fetch_pexels_photos($query, $count, $page);
    if (count($photos) === 0) {
        return 0;
    }

    // Try matching a category from the search query if none was explicitly provided
    if ($categoryId === null && $query !== "") {
        $catStmt = $pdo->query("SELECT CategoryID, CategoryName FROM Categories");
        $lowerQuery = strtolower($query);
        foreach ($catStmt->fetchAll() as $cat) {
            $catName = strtolower(trim((string) $cat["CategoryName"]));
            if ($catName !== "" && str_contains($lowerQuery, $catName)) {
                $categoryId = (int) $cat["CategoryID"];
                break;
            }
        }
    }

    $checkStmt = $pdo->prepare("SELECT PinID FROM Pins WHERE MediaURL = ? LIMIT 1");
    $insertStmt = $pdo->prepare("
        INSERT INTO Pins (CreatorUserID, Title, Description, MediaURL, IsActive)
        VALUES (?, ?, ?, ?, 1)
    ");
    $catLinkStmt = $pdo->prepare("
        INSERT IGNORE INTO PinCategories (PinID, CategoryID)
        VALUES (?, ?)
    ");

    $inserted = 0;

    try {
        $pdo->beginTransaction();

        foreach ($photos as $photo) {
            $mediaUrl = $photo["src"]["large2x"]
                ?? $photo["src"]["large"]
                ?? $photo["src"]["medium"]
                ?? "";

            if ($mediaUrl === "") {
                continue;
            }

            $checkStmt->execute([$mediaUrl]);
            if ($checkStmt->fetch()) {
                continue;
            }

            $alt = trim((string) ($photo["alt"] ?? ""));
            $photographer = trim((string) ($photo["photographer"] ?? ""));
            $title = $alt !== ""
                ? mb_substr($alt, 0, 120)
                : ($query !== "" ? ucfirst($query) . " Inspiration" : "Curated Studio Photo");

            $description = $photographer !== ""
                ? ($alt !== "" ? "{$alt} — Photo by {$photographer}" : "Photo by {$photographer}")
                : "Curated visual discovery from Pexels";

            $insertStmt->execute([
                $userId,
                $title,
                $description,
                $mediaUrl
            ]);

            $newPinId = (int) $pdo->lastInsertId();
            if ($categoryId !== null && $newPinId > 0) {
                $catLinkStmt->execute([$newPinId, $categoryId]);
            }

            $inserted++;
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
    }

    return $inserted;
}
