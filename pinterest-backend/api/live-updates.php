<?php

require_once __DIR__ . "/bootstrap.php";
require_method("GET");
require_login();

$since = trim((string) ($_GET["since"] ?? ""));
if ($since === "") {
    $since = date("Y-m-d H:i:s", time() - 60);
}
$parsed = DateTime::createFromFormat("Y-m-d H:i:s", $since);
if (!$parsed || $parsed->format("Y-m-d H:i:s") !== $since) {
    json_response([
        "success" => false,
        "message" => "since must use YYYY-MM-DD HH:MM:SS format."
    ], 422);
}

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
        GROUP_CONCAT(DISTINCT c.CategoryName ORDER BY c.CategoryName SEPARATOR ', ') AS Categories
    FROM Pins p
    JOIN Users u ON u.UserID = p.CreatorUserID
    LEFT JOIN PinCategories pc ON pc.PinID = p.PinID
    LEFT JOIN Categories c ON c.CategoryID = pc.CategoryID
    WHERE p.IsActive = 1 AND p.CreatedAt > ?
    GROUP BY
        p.PinID, p.Title, p.Description, p.MediaURL, p.CreatedAt,
        p.SourceProvider, p.AttributionName, p.AttributionURL, u.DisplayName
    ORDER BY p.CreatedAt DESC, p.PinID DESC
    LIMIT 20
");
$stmt->execute([$since]);
$items = $stmt->fetchAll();

json_response([
    "success" => true,
    "since" => $since,
    "new_count" => count($items),
    "items" => $items,
    "checked_at" => date("Y-m-d H:i:s")
]);
