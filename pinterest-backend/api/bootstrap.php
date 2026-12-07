<?php

declare(strict_types=1);

header("Content-Type: application/json; charset=UTF-8");

$allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Access-Control-Allow-Credentials: true");
}

header("Vary: Origin");

header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");

header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Expire session after 30 minutes (1800s) of inactivity
$sessionTimeoutSeconds = 1800;
if (
    isset($_SESSION["last_activity"]) &&
    (time() - (int) $_SESSION["last_activity"]) > $sessionTimeoutSeconds
) {
    $_SESSION = [];
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            "",
            time() - 42000,
            $params["path"],
            $params["domain"] ?? "",
            $params["secure"],
            $params["httponly"]
        );
    }
    session_destroy();
    session_start();
}
$_SESSION["last_activity"] = time();

require_once __DIR__ . "/../config/database.php";


function json_response(
    array $data,
    int $status = 200
): void {

    http_response_code($status);

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE
    );

    exit;
}


function get_json_input(): array {

    $raw = file_get_contents("php://input");

    $data = json_decode($raw, true);

    return is_array($data) ? $data : [];
}


function require_method(string $method): void {

    if ($_SERVER["REQUEST_METHOD"] !== $method) {

        json_response([
            "success" => false,
            "message" => "Method not allowed."
        ], 405);
    }
}


function require_login(): int {

    if (!isset($_SESSION["user_id"])) {

        json_response([
            "success" => false,
            "message" => "Please login first."
        ], 401);
    }

    return (int) $_SESSION["user_id"];
}