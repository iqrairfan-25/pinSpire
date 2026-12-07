<?php

require_once __DIR__ . "/bootstrap.php";
require_once __DIR__ . "/../config/pixabay.php";

require_method("POST");
$userId = require_login();

if (!pixabay_is_configured()) {
    json_response([
        "success" => false,
        "message" => "Pixabay is not configured. Add the API key in config/pixabay.php first."
    ], 503);
}

$data = get_json_input();
$query = trim((string) ($data["query"] ?? ""));
$categoryId = filter_var($data["category_id"] ?? null, FILTER_VALIDATE_INT);
$categoryId = ($categoryId !== false && $categoryId !== null && $categoryId > 0)
    ? (int) $categoryId
    : null;
$page = max(1, min(20, (int) ($data["page"] ?? 1)));

if ($query === "" && $categoryId !== null) {
    $categoryStmt = $pdo->prepare("SELECT CategoryName FROM Categories WHERE CategoryID = ? LIMIT 1");
    $categoryStmt->execute([$categoryId]);
    $category = $categoryStmt->fetch();
    if (!$category) {
        json_response(["success" => false, "message" => "Category not found."], 404);
    }
    $query = (string) $category["CategoryName"];
}

$inserted = ingest_pixabay_photos($pdo, $userId, $query, 15, $page, $categoryId);

json_response([
    "success" => true,
    "provider" => "Pixabay",
    "query" => $query,
    "page" => $page,
    "imported_count" => $inserted,
    "message" => $inserted > 0
        ? "New discovery content imported into MySQL."
        : "No new images were imported. The page may be exhausted or its images may already exist."
]);
