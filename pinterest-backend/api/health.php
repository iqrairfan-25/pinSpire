<?php

require_once __DIR__ . "/bootstrap.php";

json_response([
    "success" => true,
    "message" => "Pinterest API is running.",
    "database" => "Connected successfully."
]);