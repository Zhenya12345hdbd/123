<?php
// auth.php — проверка авторизации по сессии ИЛИ по Bearer-токену

$sessionLifetime = 2592000; // 30 дней

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.gc_maxlifetime', (string)$sessionLifetime);
    ini_set('session.cookie_lifetime', (string)$sessionLifetime);

    session_set_cookie_params([
        'lifetime' => $sessionLifetime,
        'path'     => '/',
        'httponly' => true,
        'secure'   => true,
        'samesite' => 'None',
    ]);

    session_start();
}

function getBearerToken(): ?string {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] 
                  ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] 
                  ?? '';

    if (empty($authHeader) && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }

    if (preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
        return $matches[1];
    }
    return null;
}

function requireAuth(): int {
    // 1. Если сессия жива — сразу пускаем
    if (!empty($_SESSION['user_id'])) {
        return (int)$_SESSION['user_id'];
    }

    // 2. Если сессия умерла после простоя — восстанавливаем её по токену из заголовка
    $token = getBearerToken();
    if ($token) {
        global $pdo;
        if (!isset($pdo)) {
            require_once __DIR__ . '/db.php';
        }

        $stmt = $pdo->prepare("SELECT id FROM users WHERE token = ? LIMIT 1");
        $stmt->execute([$token]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user) {
            $_SESSION['user_id'] = (int)$user['id'];
            return (int)$user['id'];
        }
    }

    // 3. Если ни сессии, ни токена нет — отдаём 401
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Не авторизован'], JSON_UNESCAPED_UNICODE);
    exit;
}
