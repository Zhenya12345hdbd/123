<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

// Проверяем, что пользователь авторизован
requireAuth();

try {
    // Считаем общее количество пользователей в таблице users
    $stmt = $pdo->query("SELECT COUNT(*) FROM users");
    $count = (int)$stmt->fetchColumn();

    echo json_encode(['count' => $count], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сервера: ' . $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
