<?php

require_once __DIR__ . "/bootstrap.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

if ($method === "GET") {
    $userId = require_login();
    $search = trim((string) ($_GET["q"] ?? ""));
    $categoryId = filter_var($_GET["category_id"] ?? null, FILTER_VALIDATE_INT);
    $categoryId = ($categoryId !== false && $categoryId !== null && $categoryId > 0)
        ? (int) $categoryId
        : null;
    $page = max(1, (int) ($_GET["page"] ?? 1));
    $limit = min(60, max(1, (int) ($_GET["limit"] ?? 24)));
    $beforeId = filter_var($_GET["before_id"] ?? null, FILTER_VALIDATE_INT);
    $cursorMode = $beforeId !== false && $beforeId !== null && $beforeId > 0;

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
            COALESCE(NULLIF(p.AttributionName, ''), u.DisplayName) AS CreatorName,
            GROUP_CONCAT(DISTINCT c.CategoryName ORDER BY c.CategoryName SEPARATOR ', ') AS Categories
        FROM Pins p
        JOIN Users u ON u.UserID = p.CreatorUserID
        LEFT JOIN PinCategories pc ON pc.PinID = p.PinID
        LEFT JOIN Categories c ON c.CategoryID = pc.CategoryID
        WHERE p.IsActive = 1
    ";
    $params = [];

    if ($search !== "") {
        $sql .= " AND (p.Title LIKE :title_search OR p.Description LIKE :description_search OR c.CategoryName LIKE :category_search)";
        $like = "%" . $search . "%";
        $params["title_search"] = $like;
        $params["description_search"] = $like;
        $params["category_search"] = $like;
    }
    if ($categoryId !== null) {
        $sql .= " AND EXISTS (SELECT 1 FROM PinCategories pc2 WHERE pc2.PinID = p.PinID AND pc2.CategoryID = :category_id)";
        $params["category_id"] = $categoryId;
    }
    if ($cursorMode) {
        $sql .= " AND p.PinID < :before_id";
        $params["before_id"] = (int) $beforeId;
    }

    $fetchLimit = $limit + 1;
    $sql .= " GROUP BY p.PinID ORDER BY p.PinID DESC LIMIT {$fetchLimit}";
    if (!$cursorMode) {
        $offset = ($page - 1) * $limit;
        $sql .= " OFFSET {$offset}";
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    $hasMore = count($rows) > $limit;
    if ($hasMore) {
        array_pop($rows);
    }
    $nextCursor = $rows !== [] ? (int) end($rows)["PinID"] : null;

    json_response([
        "success" => true,
        "pins" => $rows,
        "page" => $page,
        "limit" => $limit,
        "has_more" => $hasMore,
        "next_cursor" => $nextCursor,
        "pagination_mode" => $cursorMode ? "cursor" : "page"
    ]);
}

if ($method === "POST") {
    $userId = require_login();
    $data = get_json_input();

    $title = trim((string) ($data["title"] ?? ""));
    $description = trim((string) ($data["description"] ?? ""));
    $mediaUrl = trim((string) ($data["media_url"] ?? ""));
    $categoryIds = $data["category_ids"] ?? [];

    if ($title === "" || $mediaUrl === "") {
        json_response(["success" => false, "message" => "Title and media URL are required."], 422);
    }
    if (!filter_var($mediaUrl, FILTER_VALIDATE_URL)) {
        json_response(["success" => false, "message" => "Please provide a valid media URL."], 422);
    }
    if (!is_array($categoryIds)) {
        json_response(["success" => false, "message" => "category_ids must be an array."], 422);
    }

    try {
        $pdo->beginTransaction();
        $insertStmt = $pdo->prepare("
            INSERT INTO Pins
                (CreatorUserID, Title, Description, MediaURL, IsActive, SourceProvider)
            VALUES (?, ?, ?, ?, 1, 'user')
        ");
        $insertStmt->execute([$userId, $title, $description, $mediaUrl]);
        $pinId = (int) $pdo->lastInsertId();

        $categoryStmt = $pdo->prepare("INSERT IGNORE INTO PinCategories (PinID, CategoryID) VALUES (?, ?)");
        foreach ($categoryIds as $categoryId) {
            $validatedId = filter_var($categoryId, FILTER_VALIDATE_INT);
            if ($validatedId === false || $validatedId <= 0) {
                throw new InvalidArgumentException("Invalid category ID.");
            }
            $categoryStmt->execute([$pinId, $validatedId]);
        }
        $pdo->commit();
        json_response(["success" => true, "message" => "Pin created successfully.", "pin_id" => $pinId], 201);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        json_response(["success" => false, "message" => "Could not create Pin. Check category IDs."], 422);
    }
}

json_response(["success" => false, "message" => "Method not allowed."], 405);
