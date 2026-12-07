<?php

require_once __DIR__ . "/bootstrap.php";

require_method("POST");

$data = get_json_input();

$login = trim($data["login"] ?? "");
$password = $data["password"] ?? "";

if ($login === "" || $password === "") {

    json_response([
        "success" => false,
        "message" => "Username/email and password are required."
    ], 422);
}

$stmt = $pdo->prepare("
    SELECT
        UserID,
        Username,
        Email,
        PasswordHash,
        DisplayName
    FROM Users
    WHERE Username = :login1 OR Email = :login2
    LIMIT 1
");

$stmt->execute([
    "login1" => $login,
    "login2" => $login
]);

$user = $stmt->fetch();

if (!$user || !password_verify($password, $user["PasswordHash"])) {

    json_response([
        "success" => false,
        "message" => "Incorrect login details."
    ], 401);
}

session_regenerate_id(true);

$_SESSION["user_id"] = (int) $user["UserID"];

json_response([
    "success" => true,
    "message" => "Login successful.",
    "user" => [
        "user_id" => (int) $user["UserID"],
        "username" => $user["Username"],
        "email" => $user["Email"],
        "display_name" => $user["DisplayName"]
    ]
]);