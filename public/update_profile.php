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
    // 1. Проверяем, не заняты ли новые имя и фамилия другим пользователем
    $dupStmt = $pdo->prepare("SELECT id FROM users WHERE first_name = ? AND last_name = ? AND id != ? LIMIT 1");
    $dupStmt->execute([$firstName, $lastName, $me]);
    if ($dupStmt->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'Пользователь с таким именем и фамилией уже существует'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // 2. Получаем текущую аватарку и хеш пароля из БД
    $stmt = $pdo->prepare("SELECT avatar_path, password FROM users WHERE id = ?");
    $stmt->execute([$me]);
    $userRow = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$userRow) {
        http_response_code(404);
        echo json_encode(['error' => 'Пользователь не найден'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $oldAvatarPath = $userRow['avatar_path'];
    $avatarPath    = $oldAvatarPath;
    $passwordHash  = $userRow['password'];

    // 3. Если пользователь хочет сменить пароль — применяем те же строгие правила, что и при регистрации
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

        $passwordPattern = '/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?`~])[A-Za-z\d!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?`~]{8,}$/';
        if (!preg_match($passwordPattern, $newPassword)) {
            http_response_code(400);
            echo json_encode([
                'error' => 'Новый пароль должен содержать от 8 символов: только английские буквы (заглавную и строчную), цифру и спецсимвол'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);
    }

    // 4. Обработка новой аватарки
    if (!empty($_FILES['avatar']['name']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $extMap = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
            'image/avif' => 'avif',
        ];
        $mimeType = mime_content_type($_FILES['avatar']['tmp_name']) ?: '';

        if (!isset($extMap[$mimeType]) || !@getimagesize($_FILES['avatar']['tmp_name'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Допустимы только изображения (JPG, PNG, WEBP, GIF, AVIF)'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $ext = $extMap[$mimeType];
        $uploadDir = __DIR__ . '/uploads/avatars';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $fileName = 'avatar_' . $me . '_' . time() . '.' . $ext;
        $fullPath = $uploadDir . '/' . $fileName;

        if (move_uploaded_file($_FILES['avatar']['tmp_name'], $fullPath)) {
            $avatarPath = '/uploads/avatars/' . $fileName;

            // Удаляем старую аватарку с диска, если она была
            if ($oldAvatarPath && str_starts_with($oldAvatarPath, '/uploads/avatars/')) {
                $oldFullPath = __DIR__ . $oldAvatarPath;
                if (is_file($oldFullPath)) {
                    @unlink($oldFullPath);
                }
            }
        }
    }

    // 5. Сохраняем в БД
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

} catch (Throwable $e) {
    error_log("update_profile: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сохранения профиля'], JSON_UNESCAPED_UNICODE);
}
