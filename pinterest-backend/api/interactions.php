<?php

require_once __DIR__ . "/bootstrap.php";
require_method("POST");
$userId = require_login();
$data = get_json_input();

$pinId = filter_var($data["pin_id"] ?? null, FILTER_VALIDATE_INT);
$type = trim((string) ($data["interaction_type"] ?? ""));
$allowedTypes = ["impression", "view", "click", "like", "hide", "share"];

if (!$pinId || !in_array($type, $allowedTypes, true)) {
    json_response([
        "success" => false,
        "message" => "Invalid Pin ID or interaction type."
    ], 422);
}

$pinStmt = $pdo->prepare("SELECT PinID FROM Pins WHERE PinID = ? AND IsActive = 1 LIMIT 1");
$pinStmt->execute([$pinId]);
if (!$pinStmt->fetch()) {
    json_response([
        "success" => false,
        "message" => "Pin not found or inactive."
    ], 404);
}

try {
    $stmt = $pdo->prepare("
        INSERT INTO UserInteractions (UserID, PinID, InteractionType)
        VALUES (?, ?, ?)
    ");
    $stmt->execute([$userId, $pinId, $type]);

    json_response([
        "success" => true,
        "message" => "Interaction recorded.",
        "interaction_type" => $type,
        "pin_id" => $pinId
    ], 201);
} catch (PDOException $e) {
    json_response([
        "success" => false,
        "message" => "Could not record interaction."
    ], 422);
}
