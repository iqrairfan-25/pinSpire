<?php

require_once __DIR__ . "/bootstrap.php";

$userId = require_login();

$stmt = $pdo->prepare("
    SELECT
        (SELECT COUNT(*)
         FROM Boards
         WHERE OwnerUserID = ?) AS TotalBoards,

        (SELECT COUNT(*)
         FROM UserInteractions
         WHERE UserID = ?) AS TotalInteractions,

        (SELECT COUNT(*)
         FROM SearchHistory
         WHERE UserID = ?) AS TotalSearches,

        (SELECT COUNT(*)
         FROM Recommendations
         WHERE UserID = ?) AS TotalRecommendations,

        (SELECT COUNT(*)
         FROM BoardPins bp
         JOIN Boards b ON bp.BoardID = b.BoardID
         WHERE b.OwnerUserID = ?) AS TotalSavedPins,

        (SELECT COUNT(*)
         FROM Pins
         WHERE IsActive = 1) AS TotalActivePins
");

$stmt->execute([
    $userId,
    $userId,
    $userId,
    $userId,
    $userId
]);

$stats = $stmt->fetch();


$topStmt = $pdo->prepare("
    SELECT
        c.CategoryName,
        COUNT(*) AS InteractionCount

    FROM UserInteractions ui

    JOIN PinCategories pc
        ON ui.PinID = pc.PinID

    JOIN Categories c
        ON pc.CategoryID = c.CategoryID

    WHERE ui.UserID = ?

    GROUP BY c.CategoryID, c.CategoryName

    ORDER BY InteractionCount DESC

    LIMIT 5
");

$topStmt->execute([$userId]);

json_response([
    "success" => true,
    "statistics" => $stats,
    "top_categories" => $topStmt->fetchAll()
]);