<?php
header('Content-Type: application/json; charset=utf-8');

// Динамический CORS для поддержки cookies (credentials: 'include') в React и APK
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require 'db.php';
require 'auth.php'; // подключаем вместо простого session_start(), чтобы применились 30 дней жизни куки

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['username']) || !isset($input['password'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Введите имя и пароль'], JSON_UNESCAPED_UNICODE);
    exit;
}

$fullName = trim($input['username']);
$parts = preg_split('/\s+/', $fullName, 2);
$first = $parts[0] ?? '';
$last  = $parts[1] ?? '';
$password = $input['password'];

if ($first === '' || $last === '' || $password === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Заполните все поля'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE first_name = ? AND last_name = ?");
    $stmt->execute([$first, $last]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password'])) {
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int)$user['id'];

        $token = bin2hex(random_bytes(32));
        $upd = $pdo->prepare("UPDATE users SET token = ? WHERE id = ?");
        $upd->execute([$token, $user['id']]);

        echo json_encode([
            'success'     => true,
            'id'          => (int)$user['id'],
            'first_name'  => $user['first_name'],
            'last_name'   => $user['last_name'],
            'avatar_path' => $user['avatar_path'],
            'token'       => $token,
            'created_at'  => $user['created_at'] ?? null,
        ], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(401);
        echo json_encode(['error' => 'Неверное имя или пароль'], JSON_UNESCAPED_UNICODE);
    }
} catch (Throwable $e) {
    error_log("login error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сервера'], JSON_UNESCAPED_UNICODE);
}
