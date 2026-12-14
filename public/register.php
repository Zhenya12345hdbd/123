<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php'; // запускает сессию с правильными параметрами куки

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Метод не разрешён'], JSON_UNESCAPED_UNICODE);
    exit;
}

// 1. Проверка полей
$firstName = trim($_POST['firstName'] ?? '');
$lastName  = trim($_POST['lastName'] ?? '');
$password  = $_POST['password'] ?? '';

if ($firstName === '' || $lastName === '' || $password === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Заполните все поля'], JSON_UNESCAPED_UNICODE);
    exit;
}

// 2. Проверка пароля: только английские буквы (заглавная и строчная), цифра и спецсимвол, от 8 знаков
$passwordPattern = '/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?`~])[A-Za-z\d!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?`~]{8,}$/';

if (!preg_match($passwordPattern, $password)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Пароль должен содержать от 8 символов: только английские буквы (заглавную и строчную), цифру и спецсимвол'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// 3. Проверка капчи (ДО загрузки файла!)
$captchaInput = trim($_POST['captcha'] ?? '');
$captchaCode  = $_SESSION['captcha_code'] ?? '';
$captchaTime  = $_SESSION['captcha_time'] ?? 0;

unset($_SESSION['captcha_code'], $_SESSION['captcha_time']);

if ($captchaCode === '' || $captchaTime === 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Капча не найдена. Обновите страницу.'], JSON_UNESCAPED_UNICODE);
    exit;
}

if (time() - $captchaTime > 600) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Капча устарела. Обновите страницу.'], JSON_UNESCAPED_UNICODE);
    exit;
}

if (strtolower($captchaInput) !== $captchaCode) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Неверный код капчи.'], JSON_UNESCAPED_UNICODE);
    exit;
}

// 4. Проверка на дубликат имени и фамилии
$checkStmt = $pdo->prepare("SELECT id FROM users WHERE first_name = ? AND last_name = ? LIMIT 1");
$checkStmt->execute([$firstName, $lastName]);
if ($checkStmt->fetch()) {
    http_response_code(409);
    echo json_encode(['success' => false, 'error' => 'Пользователь с таким именем и фамилией уже существует'], JSON_UNESCAPED_UNICODE);
    exit;
}

// 5. Загрузка аватара с проверкой реального содержимого файла
$avatarPath = null;
$uploadDir  = __DIR__ . '/uploads/avatars/';

if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $file     = $_FILES['avatar'];
    $realMime = mime_content_type($file['tmp_name']) ?: '';

    $extMap = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/avif' => 'avif',
        'image/webp' => 'webp',
    ];

    if (!isset($extMap[$realMime]) || !@getimagesize($file['tmp_name'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Допускаются только JPG, PNG, AVIF, WEBP'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $extension   = $extMap[$realMime];
    $newFileName = 'user_' . time() . '_' . random_int(100, 999) . '.' . $extension;
    $targetPath  = $uploadDir . $newFileName;

    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
        $avatarPath = '/uploads/avatars/' . $newFileName;
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Не удалось сохранить файл'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

// 6. INSERT
$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

try {
    $stmt = $pdo->prepare("INSERT INTO users (first_name, last_name, password, avatar_path) VALUES (?, ?, ?, ?)");
    $stmt->execute([$firstName, $lastName, $hashedPassword, $avatarPath]);

    $userId = (int)$pdo->lastInsertId();

    echo json_encode([
        'success'     => true,
        'id'          => $userId,
        'first_name'  => $firstName,
        'last_name'   => $lastName,
        'avatar_path' => $avatarPath,
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log("register: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Ошибка БД'], JSON_UNESCAPED_UNICODE);
}
