<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();

$firstName   = trim($_POST['first_name'] ?? '');
$lastName    = trim($_POST['last_name'] ?? '');
$oldPassword = $_POST['old_password'] ?? '';
$newPassword = $_POST['new_password'] ?? '';

if ($firstName === '' || $lastName === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Имя и фамилия не могут быть пустыми'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    // 1. Получаем текущую аватарку и хеш пароля из БД
    // (если колонка пароля у вас называется иначе, например password_hash, поправьте название здесь и в UPDATE)
    $stmt = $pdo->prepare("SELECT avatar_path, password FROM users WHERE id = ?");
    $stmt->execute([$me]);
    $userRow = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$userRow) {
        http_response_code(404);
        echo json_encode(['error' => 'Пользователь не найден'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $avatarPath   = $userRow['avatar_path'];
    $passwordHash = $userRow['password'];

    // 2. Если пользователь хочет сменить пароль
    if ($newPassword !== '') {
        if ($oldPassword === '') {
            http_response_code(400);
            echo json_encode(['error' => 'Введите текущий пароль для подтверждения'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if (!password_verify($oldPassword, $passwordHash)) {
            http_response_code(400);
            echo json_encode(['error' => 'Текущий пароль указан неверно'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if (mb_strlen($newPassword) < 6) {
            http_response_code(400);
            echo json_encode(['error' => 'Новый пароль должен быть не короче 6 символов'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);
    }

    // 3. Обработка новой аватарки (если выбрана)
    if (!empty($_FILES['avatar']['name']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
        $mimeType = mime_content_type($_FILES['avatar']['tmp_name']);

        if (!in_array($mimeType, $allowedTypes, true)) {
            http_response_code(400);
            echo json_encode(['error' => 'Допустимы только изображения (JPG, PNG, WEBP, GIF, AVIF)'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $ext = pathinfo($_FILES['avatar']['name'], PATHINFO_EXTENSION) ?: 'jpg';
        $uploadDir = __DIR__ . '/uploads/avatars';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $fileName = 'avatar_' . $me . '_' . time() . '.' . $ext;
        $fullPath = $uploadDir . '/' . $fileName;

        if (move_uploaded_file($_FILES['avatar']['tmp_name'], $fullPath)) {
            $avatarPath = '/uploads/avatars/' . $fileName;
        }
    }

    // 4. Сохраняем всё в БД
    $updateStmt = $pdo->prepare("
        UPDATE users 
        SET first_name = ?, last_name = ?, avatar_path = ?, password = ? 
        WHERE id = ?
    ");
    $updateStmt->execute([$firstName, $lastName, $avatarPath, $passwordHash, $me]);

    $_SESSION['first_name'] = $firstName;
    $_SESSION['last_name']  = $lastName;

    echo json_encode([
        'success'     => true,
        'first_name'  => $firstName,
        'last_name'   => $lastName,
        'avatar_path' => $avatarPath,
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log("update_profile: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сохранения профиля'], JSON_UNESCAPED_UNICODE);
}
