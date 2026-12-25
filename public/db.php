<?php
// db.php — подключение к MySQL на VDS
/* $host = '127.0.0.1'; */
$host = 'MySQL-8.0';
$dbname = 'chat_db';
$user = 'root';
/* $user = 'chat_user'; */
/* $pass = 'Abarov199312!'; */ // <-- Замени на свой пароль от chat_user
$pass = '';
try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (PDOException $e) {
    error_log("DB connection error: " . $e->getMessage());
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Ошибка подключения к базе данных'], JSON_UNESCAPED_UNICODE);
    exit;
}
