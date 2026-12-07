<?php

require_once __DIR__ . "/bootstrap.php";

$userId = require_login();


if ($_SERVER["REQUEST_METHOD"] === "GET") {

    $stmt = $pdo->prepare("
        SELECT
            b.BoardID,
            b.BoardName,
            b.Description,
            b.IsPrivate,
            b.CreatedAt,
            COUNT(bp.PinID) AS PinCount

        FROM Boards b

        LEFT JOIN BoardPins bp
            ON b.BoardID = bp.BoardID

        WHERE b.OwnerUserID = ?

        GROUP BY b.BoardID
        ORDER BY b.CreatedAt DESC
    ");

    $stmt->execute([$userId]);

    json_response([
        "success" => true,
        "boards" => $stmt->fetchAll()
    ]);
}


if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $data = get_json_input();

    $boardName = trim($data["board_name"] ?? "");
    $description = trim($data["description"] ?? "");
    $isPrivate = !empty($data["is_private"]) ? 1 : 0;

    if ($boardName === "") {

        json_response([
            "success" => false,
            "message" => "Board name is required."
        ], 422);
    }

    $stmt = $pdo->prepare("
        INSERT INTO Boards
        (OwnerUserID, BoardName, Description, IsPrivate)
        VALUES (?, ?, ?, ?)
    ");

    $stmt->execute([
        $userId,
        $boardName,
        $description,
        $isPrivate
    ]);

    json_response([
        "success" => true,
        "message" => "Board created successfully.",
        "board_id" => (int) $pdo->lastInsertId()
    ], 201);
}


json_response([
    "success" => false,
    "message" => "Method not allowed."
], 405);