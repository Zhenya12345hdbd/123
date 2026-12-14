<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();
$search = trim($_GET['search'] ?? '');

try {
    if ($search !== '') {
        // Экранируем % и _, чтобы их ввод не ломал поиск
        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
        $pattern = "%$escaped%";

        $sql = "SELECT id, first_name, last_name, avatar_path 
                FROM users 
                WHERE id != ? 
                  AND (first_name LIKE ? OR last_name LIKE ? OR CONCAT(first_name, ' ', last_name) LIKE ?)
                LIMIT 50";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$me, $pattern, $pattern, $pattern]);
    } else {
        $stmt = $pdo->prepare("SELECT id, first_name, last_name, avatar_path FROM users WHERE id != ? LIMIT 50");
        $stmt->execute([$me]);
    }

    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($users as &$u) {
        $u['id'] = (int)$u['id'];
    }
    unset($u);

    echo json_encode($users, JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log("get_users error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сервера'], JSON_UNESCAPED_UNICODE);
}
