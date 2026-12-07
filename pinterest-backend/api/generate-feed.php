<?php

require_once __DIR__ . "/bootstrap.php";

require_method("POST");
$userId = require_login();

// 1. Build a recent-interest profile. Recent saves/likes count more than views.
$interestStmt = $pdo->prepare("
    SELECT
        pc.CategoryID,
        SUM(
            CASE ui.InteractionType
                WHEN 'save' THEN 8
                WHEN 'like' THEN 6
                WHEN 'share' THEN 4
                WHEN 'click' THEN 3
                WHEN 'view' THEN 1
                ELSE 0
            END
            * CASE
                WHEN ui.InteractionAt >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1.00
                WHEN ui.InteractionAt >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 0.65
                ELSE 0.30
              END
        ) AS InterestWeight
    FROM UserInteractions ui
    JOIN PinCategories pc ON pc.PinID = ui.PinID
    WHERE ui.UserID = ?
      AND ui.InteractionType IN ('save', 'like', 'share', 'click', 'view')
      AND ui.InteractionAt >= DATE_SUB(NOW(), INTERVAL 90 DAY)
    GROUP BY pc.CategoryID
");
$interestStmt->execute([$userId]);
$categoryWeights = [];
foreach ($interestStmt->fetchAll() as $row) {
    $categoryWeights[(int) $row["CategoryID"]] = (float) $row["InterestWeight"];
}

// Candidate query: hide explicit dismissals and avoid recently seen pins.
$fetchCandidates = function (bool $excludeRecentImpressions) use ($pdo, $userId): array {
    $impressionClause = $excludeRecentImpressions ? "
        AND NOT EXISTS (
            SELECT 1
            FROM UserInteractions seen
            WHERE seen.UserID = :seen_user_id
              AND seen.PinID = p.PinID
              AND seen.InteractionType = 'impression'
              AND seen.InteractionAt >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        )
    " : "";

    $sql = "
        SELECT
            p.PinID,
            p.Title,
            p.Description,
            p.MediaURL,
            p.CreatedAt,
            p.CreatorUserID,
            p.SourceProvider,
            p.AttributionName,
            p.AttributionURL,
            c.CategoryID,
            c.CategoryName,
            COALESCE(pop.EngagementCount, 0) AS EngagementCount
        FROM Pins p
        LEFT JOIN PinCategories pc ON pc.PinID = p.PinID
        LEFT JOIN Categories c ON c.CategoryID = pc.CategoryID
        LEFT JOIN (
            SELECT
                PinID,
                SUM(CASE WHEN InteractionType IN ('like', 'save', 'share') THEN 1 ELSE 0 END) AS EngagementCount
            FROM UserInteractions
            GROUP BY PinID
        ) pop ON pop.PinID = p.PinID
        WHERE p.IsActive = 1
          AND NOT EXISTS (
              SELECT 1
              FROM UserInteractions hidden
              WHERE hidden.UserID = :hidden_user_id
                AND hidden.PinID = p.PinID
                AND hidden.InteractionType = 'hide'
          )
          {$impressionClause}
        ORDER BY p.CreatedAt DESC, p.PinID DESC
    ";

    $stmt = $pdo->prepare($sql);
    $params = ["hidden_user_id" => $userId];
    if ($excludeRecentImpressions) {
        $params["seen_user_id"] = $userId;
    }
    $stmt->execute($params);
    return $stmt->fetchAll();
};

$rows = $fetchCandidates(true);
// Small inventory fallback: allow recently seen content back into the pool,
// but never reintroduce content the user explicitly hid.
if (count($rows) < 12) {
    $rows = $fetchCandidates(false);
}

// 2. Collapse the joined category rows into one candidate per pin.
$candidates = [];
foreach ($rows as $row) {
    $pinId = (int) $row["PinID"];
    if (!isset($candidates[$pinId])) {
        $candidates[$pinId] = [
            "PinID" => $pinId,
            "Title" => $row["Title"],
            "Description" => $row["Description"],
            "MediaURL" => $row["MediaURL"],
            "CreatedAt" => $row["CreatedAt"],
            "CreatorUserID" => (int) $row["CreatorUserID"],
            "SourceProvider" => $row["SourceProvider"],
            "AttributionName" => $row["AttributionName"],
            "AttributionURL" => $row["AttributionURL"],
            "CategoryIDs" => [],
            "Categories" => [],
            "EngagementCount" => (int) $row["EngagementCount"]
        ];
    }
    if ($row["CategoryID"] !== null) {
        $categoryId = (int) $row["CategoryID"];
        $candidates[$pinId]["CategoryIDs"][$categoryId] = $categoryId;
        $candidates[$pinId]["Categories"][$categoryId] = (string) $row["CategoryName"];
    }
}

// 3. Rank using affinity + freshness + community engagement + exploration.
$rankedPins = [];
$now = time();
foreach ($candidates as $pin) {
    $bestWeight = 0.0;
    $primaryCategory = null;
    foreach ($pin["CategoryIDs"] as $categoryId) {
        $weight = $categoryWeights[$categoryId] ?? 0.0;
        if ($weight > $bestWeight) {
            $bestWeight = $weight;
            $primaryCategory = $categoryId;
        }
    }

    // Cold-start users still receive a diversified discovery feed.
    if ($primaryCategory === null && $pin["CategoryIDs"] !== []) {
        $categoryValues = array_values($pin["CategoryIDs"]);
        $primaryCategory = (int) $categoryValues[0];
    }

    $createdTimestamp = strtotime((string) $pin["CreatedAt"]);
    $ageHours = max(0.0, ($now - ($createdTimestamp ?: $now)) / 3600);
    $freshness = max(0.0, 1.0 - ($ageHours / (24.0 * 21.0)));
    $affinity = min(1.0, $bestWeight / 16.0);
    $engagement = min(1.0, log(1.0 + $pin["EngagementCount"]) / log(21.0));
    $exploration = (($pin["PinID"] * 37) % 100) / 100.0;

    $score = (0.55 * $affinity)
        + (0.20 * $freshness)
        + (0.15 * $engagement)
        + (0.10 * $exploration);

    if ($bestWeight > 0) {
        $reason = "Based on your recent interest in " . ($pin["Categories"][$primaryCategory] ?? "this category");
    } elseif ($ageHours <= 48) {
        $reason = "Freshly added to the community";
    } elseif ($engagement >= 0.25) {
        $reason = "Popular with the community";
    } else {
        $reason = "Picked to broaden your discovery";
    }

    $pin["CategoryIDs"] = array_values($pin["CategoryIDs"]);
    $pin["Categories"] = array_values($pin["Categories"]);
    $pin["PrimaryCategory"] = $primaryCategory;
    $pin["RelevanceScore"] = round($score, 6);
    $pin["RecommendationReason"] = $reason;
    $pin["EngagementCount"] = (int) $pin["EngagementCount"];
    $rankedPins[] = $pin;
}

usort($rankedPins, static function (array $a, array $b): int {
    $scoreCompare = $b["RelevanceScore"] <=> $a["RelevanceScore"];
    if ($scoreCompare !== 0) {
        return $scoreCompare;
    }
    $dateCompare = strcmp((string) $b["CreatedAt"], (string) $a["CreatedAt"]);
    return $dateCompare !== 0 ? $dateCompare : ($b["PinID"] <=> $a["PinID"]);
});

// 4. Diversity pass: at most four pins per primary category before filling gaps.
$selected = [];
$selectedIds = [];
$categoryCounts = [];
$feedLimit = 60;
foreach ($rankedPins as $pin) {
    if (count($selected) >= $feedLimit) {
        break;
    }
    $categoryKey = $pin["PrimaryCategory"] === null
        ? "uncategorized"
        : (string) $pin["PrimaryCategory"];
    if (($categoryCounts[$categoryKey] ?? 0) >= 4) {
        continue;
    }
    $selected[] = $pin;
    $selectedIds[$pin["PinID"]] = true;
    $categoryCounts[$categoryKey] = ($categoryCounts[$categoryKey] ?? 0) + 1;
}
foreach ($rankedPins as $pin) {
    if (count($selected) >= $feedLimit) {
        break;
    }
    if (!isset($selectedIds[$pin["PinID"]])) {
        $selected[] = $pin;
        $selectedIds[$pin["PinID"]] = true;
    }
}

// 5. Persist a recommendation snapshot. Impressions are NOT created here:
// React records them only when a card is actually visible on screen.
try {
    $pdo->beginTransaction();

    $recommendationStmt = $pdo->prepare("
        INSERT INTO Recommendations (UserID, ModelVersion)
        VALUES (?, ?)
    ");
    $recommendationStmt->execute([$userId, "pinspire-live-ranking-v2"]);
    $recommendationId = (int) $pdo->lastInsertId();

    $itemStmt = $pdo->prepare("
        INSERT INTO RecommendationItems
            (RecommendationID, PinID, RankPosition, RelevanceScore, RecommendationReason)
        VALUES (?, ?, ?, ?, ?)
    ");

    $rank = 1;
    foreach ($selected as $pin) {
        $itemStmt->execute([
            $recommendationId,
            $pin["PinID"],
            $rank++,
            $pin["RelevanceScore"],
            $pin["RecommendationReason"]
        ]);
    }

    $pdo->commit();
    json_response([
        "success" => true,
        "message" => "Personalized discovery feed generated.",
        "recommendation_id" => $recommendationId,
        "model_version" => "pinspire-live-ranking-v2",
        "total_pins" => count($selected),
        "generated_at" => date("Y-m-d H:i:s"),
        "items" => $selected
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    json_response([
        "success" => false,
        "message" => "Could not generate recommendations. Check the database migration and table structure."
    ], 500);
}
