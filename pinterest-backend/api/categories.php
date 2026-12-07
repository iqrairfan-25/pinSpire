<?php

require_once __DIR__ . "/bootstrap.php";

require_method("GET");

$stmt = $pdo->query("
    SELECT CategoryID, CategoryName
    FROM Categories
    ORDER BY CategoryName
");

json_response([
    "success" => true,
    "categories" => $stmt->fetchAll()
]);