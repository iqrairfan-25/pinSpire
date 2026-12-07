<?php

require_once __DIR__ . "/bootstrap.php";

$userId = require_login();

$method = $_SERVER["REQUEST_METHOD"];


function verify_board_owner(
    PDO $pdo,
    int $boardId,
    int $userId
): bool {

    $stmt = $pdo->prepare("
        SELECT BoardID
        FROM Boards
        WHERE BoardID = ?
        AND OwnerUserID = ?
    ");

    $stmt->execute([$boardId, $userId]);

    return (bool) $stmt->fetch();
}


if ($method === "GET") {

    $boardId = filter_input(
        INPUT_GET,
        "board_id",
        FILTER_VALIDATE_INT
    );

    if (!$boardId || !verify_board_owner($pdo, $boardId, $userId)) {

        json_response([
            "success" => false,
            "message" => "Board not found."
        ], 404);
    }

    $stmt = $pdo->prepare("
        SELECT
            p.PinID,
            p.Title,
            p.Description,
            p.MediaURL,
            bp.SavedAt

        FROM BoardPins bp

        JOIN Pins p
            ON bp.PinID = p.PinID

        WHERE bp.BoardID = ?

        ORDER BY bp.SavedAt DESC
    ");

    $stmt->execute([$boardId]);

    json_response([
        "success" => true,
        "pins" => $stmt->fetchAll()
    ]);
}


if ($method === "POST") {

    $data = get_json_input();

    $boardId = filter_var(
        $data["board_id"] ?? null,
        FILTER_VALIDATE_INT
    );

    $pinId = filter_var(
        $data["pin_id"] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$boardId || !$pinId) {

        json_response([
            "success" => false,
            "message" => "Board ID and Pin ID are required."
        ], 422);
    }

    if (!verify_board_owner($pdo, $boardId, $userId)) {

        json_response([
            "success" => false,
            "message" => "You cannot modify this Board."
        ], 403);
    }

    try {

        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            INSERT INTO BoardPins (BoardID, PinID)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE
                SavedAt = CURRENT_TIMESTAMP
        ");

        $stmt->execute([$boardId, $pinId]);

        $stmt = $pdo->prepare("
            INSERT INTO UserInteractions
            (UserID, PinID, InteractionType)
            VALUES (?, ?, 'save')
        ");

        $stmt->execute([$userId, $pinId]);

        $pdo->commit();

        json_response([
            "success" => true,
            "message" => "Pin saved to Board."
        ], 201);

    } catch (Throwable $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        json_response([
            "success" => false,
            "message" => "Could not save Pin. Check the Pin ID."
        ], 422);
    }
}


if ($method === "DELETE") {

    $boardId = filter_input(
        INPUT_GET,
        "board_id",
        FILTER_VALIDATE_INT
    );

    $pinId = filter_input(
        INPUT_GET,
        "pin_id",
        FILTER_VALIDATE_INT
    );

    if (!$boardId || !$pinId) {

        json_response([
            "success" => false,
            "message" => "Board ID and Pin ID are required."
        ], 422);
    }

    if (!verify_board_owner($pdo, $boardId, $userId)) {

        json_response([
            "success" => false,
            "message" => "Board not found."
        ], 404);
    }

    $stmt = $pdo->prepare("
        DELETE FROM BoardPins
        WHERE BoardID = ?
        AND PinID = ?
    ");

    $stmt->execute([$boardId, $pinId]);

    json_response([
        "success" => true,
        "message" => "Pin removed from Board."
    ]);
}


json_response([
    "success" => false,
    "message" => "Method not allowed."
], 405);