<?php

require_once __DIR__ . "/bootstrap.php";
require_once __DIR__ . "/../config/pixabay.php";

require_method("POST");

$userId = require_login();

$data = get_json_input();

$query = trim($data["query"] ?? "");

if ($query === "") {

    json_response([
        "success" => false,
        "message" => "Search query is required."
    ], 422);
}


// Save the search history.

$historyStmt = $pdo->prepare("
    INSERT INTO SearchHistory
    (UserID, SearchQuery)
    VALUES (?, ?)
");

$historyStmt->execute([
    $userId,
    $query
]);


function run_pin_search(PDO $pdo, string $query): array {
    $stmt = $pdo->prepare("
        SELECT
            p.PinID,
            p.Title,
            p.Description,
            p.MediaURL,
            p.CreatedAt,
            p.SourceProvider,
            p.AttributionName,
            p.AttributionURL,
            COALESCE(NULLIF(p.AttributionName, ''), u.DisplayName) AS CreatorName,
            GROUP_CONCAT(
                DISTINCT c.CategoryName
                ORDER BY c.CategoryName
                SEPARATOR ', '
            ) AS Categories

        FROM Pins p

        JOIN Users u ON u.UserID = p.CreatorUserID

        LEFT JOIN PinCategories pc
            ON p.PinID = pc.PinID

        LEFT JOIN Categories c
            ON pc.CategoryID = c.CategoryID

        WHERE p.IsActive = 1
        AND (
            p.Title LIKE :title_search
            OR p.Description LIKE :description_search
            OR c.CategoryName LIKE :category_search
        )

        GROUP BY p.PinID
        ORDER BY p.CreatedAt DESC
        LIMIT 60
    ");

    $searchValue = "%" . $query . "%";

    $stmt->execute([
        "title_search" => $searchValue,
        "description_search" => $searchValue,
        "category_search" => $searchValue
    ]);

    return $stmt->fetchAll();
}


// 1. Search local MySQL first (Title, Description, and CategoryName).
$results = run_pin_search($pdo, $query);

// 2. If fewer than 10 matches and Pixabay is configured, fetch & persist live photos.
if (count($results) < 10 && pixabay_is_configured()) {
    $added = ingest_pixabay_photos($pdo, $userId, $query, 12, 1);
    if ($added > 0) {
        $results = run_pin_search($pdo, $query);
    }
}

// 3. Return recent distinct search history for this user.
$recentStmt = $pdo->prepare("
    SELECT SearchQuery
    FROM SearchHistory
    WHERE UserID = ?
");
$recentStmt->execute([$userId]);
$allQueries = array_column($recentStmt->fetchAll(), "SearchQuery");
$uniqueRecent = array_slice(array_values(array_unique(array_reverse($allQueries))), 0, 8);

json_response([
    "success" => true,
    "query" => $query,
    "results" => $results,
    "search_history" => $uniqueRecent
]);