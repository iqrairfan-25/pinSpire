<?php

require_once __DIR__ . "/bootstrap.php";
require_method("GET");
$userId = require_login();

$page = max(1, (int) ($_GET["page"] ?? 1));
$limit = min(60, max(1, (int) ($_GET["limit"] ?? 24)));
$offset = ($page - 1) * $limit;

$latestStmt = $pdo->prepare("
    SELECT RecommendationID, GeneratedAt
    FROM Recommendations
    WHERE UserID = ?
    ORDER BY GeneratedAt DESC, RecommendationID DESC
    LIMIT 1
");
$latestStmt->execute([$userId]);
$latest = $latestStmt->fetch();

if (!$latest) {
    json_response([
        "success" => true,
        "recommendation_id" => null,
        "generated_at" => null,
        "feed" => [],
        "page" => $page,
        "limit" => $limit,
        "total" => 0,
        "has_more" => false
    ]);
}

$recommendationId = (int) $latest["RecommendationID"];
$countStmt = $pdo->prepare("
    SELECT COUNT(*)
    FROM RecommendationItems ri
    JOIN Pins p ON p.PinID = ri.PinID
    WHERE ri.RecommendationID = ? AND p.IsActive = 1
");
$countStmt->execute([$recommendationId]);
$total = (int) $countStmt->fetchColumn();

$sql = "
    SELECT
        ri.PinID,
        ri.RankPosition,
        ri.RelevanceScore,
        ri.RecommendationReason,
        p.Title,
        p.Description,
        p.MediaURL,
        p.CreatedAt,
        p.SourceProvider,
        p.AttributionName,
        p.AttributionURL,
        COALESCE(NULLIF(p.AttributionName, ''), u.DisplayName) AS CreatorName,
        GROUP_CONCAT(DISTINCT c.CategoryName ORDER BY c.CategoryName SEPARATOR ', ') AS Categories
    FROM RecommendationItems ri
    JOIN Pins p ON p.PinID = ri.PinID
    JOIN Users u ON u.UserID = p.CreatorUserID
    LEFT JOIN PinCategories pc ON pc.PinID = p.PinID
    LEFT JOIN Categories c ON c.CategoryID = pc.CategoryID
    WHERE ri.RecommendationID = ? AND p.IsActive = 1
    GROUP BY
        ri.PinID, ri.RankPosition, ri.RelevanceScore, ri.RecommendationReason,
        p.Title, p.Description, p.MediaURL, p.CreatedAt, p.SourceProvider,
        p.AttributionName, p.AttributionURL, u.DisplayName
    ORDER BY ri.RankPosition ASC
    LIMIT {$limit} OFFSET {$offset}
";
$stmt = $pdo->prepare($sql);
$stmt->execute([$recommendationId]);
$items = $stmt->fetchAll();

json_response([
    "success" => true,
    "recommendation_id" => $recommendationId,
    "generated_at" => $latest["GeneratedAt"],
    "feed" => $items,
    "page" => $page,
    "limit" => $limit,
    "total" => $total,
    "has_more" => ($offset + count($items)) < $total
]);
