<?php

require_once __DIR__ . "/bootstrap.php";

$userId = require_login();

$stmt = $pdo->prepare("
    SELECT
        UserID,
        Username,
        Email,
        DisplayName,
        JoinedAt
    FROM Users
    WHERE UserID = ?
");

$stmt->execute([$userId]);

$user = $stmt->fetch();

if (!$user) {

    json_response([
        "success" => false,
        "message" => "User not found."
    ], 404);
}

json_response([
    "success" => true,
    "user" => $user
]);