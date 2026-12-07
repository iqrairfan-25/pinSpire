<?php

require_once __DIR__ . "/bootstrap.php";

require_method("POST");

$data = get_json_input();

$username = trim($data["username"] ?? "");
$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";
$displayName = trim($data["display_name"] ?? "");

if ($username === "" || $email === "" || $password === "") {

    json_response([
        "success" => false,
        "message" => "Username, email and password are required."
    ], 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {

    json_response([
        "success" => false,
        "message" => "Invalid email address."
    ], 422);
}

if (strlen($password) < 8) {

    json_response([
        "success" => false,
        "message" => "Password must contain at least 8 characters."
    ], 422);
}

if (strlen($username) > 50) {

    json_response([
        "success" => false,
        "message" => "Username is too long."
    ], 422);
}

try {

    $hash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare("
        INSERT INTO Users
        (Username, Email, PasswordHash, DisplayName)
        VALUES (?, ?, ?, ?)
    ");

    $stmt->execute([
        $username,
        $email,
        $hash,
        $displayName
    ]);

    $userId = (int) $pdo->lastInsertId();

    session_regenerate_id(true);

    $_SESSION["user_id"] = $userId;

    json_response([
        "success" => true,
        "message" => "Account created successfully.",
        "user" => [
            "user_id" => $userId,
            "username" => $username,
            "email" => $email,
            "display_name" => $displayName
        ]
    ], 201);

} catch (PDOException $e) {

    if ($e->getCode() === "23000") {

        json_response([
            "success" => false,
            "message" => "Username or email already exists."
        ], 409);
    }

    json_response([
        "success" => false,
        "message" => "Could not create account."
    ], 500);
}