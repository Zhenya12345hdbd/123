<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'Файл не загружен'], JSON_UNESCAPED_UNICODE);
    exit;
}

$file     = $_FILES['file'];
$origName = $file['name'];
$size     = (int)$file['size'];

if ($size <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Пустой файл'], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($size > 100 * 1024 * 1024) {
    http_response_code(413);
    echo json_encode(['error' => 'Файл больше 100 МБ'], JSON_UNESCAPED_UNICODE);
    exit;
}

$ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
$allowedExt = [
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp',
    'mp4', 'webm', 'mov', 'avi', 'mkv',
    'mp3', 'wav', 'ogg', 'm4a', 'aac', 'opus',
    'pdf', 'txt', 'csv', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'zip', 'rar', '7z', 'tar', 'gz'
];

if ($ext === '' || !in_array($ext, $allowedExt, true)) {
    http_response_code(400);
    echo json_encode(['error' => 'Недопустимый тип файла'], JSON_UNESCAPED_UNICODE);
    exit;
}

$mime = mime_content_type($file['tmp_name']);
if (!$mime) {
    http_response_code(400);
    echo json_encode(['error' => 'Не удалось определить MIME'], JSON_UNESCAPED_UNICODE);
    exit;
}

$type    = 'files';
$isVoice = str_starts_with($origName, 'voice_');

if ($isVoice || str_starts_with($mime, 'audio/') || in_array($ext, ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'opus'], true)) {
    $type = 'audio';
} elseif (str_starts_with($mime, 'image/')) {
    if (!@getimagesize($file['tmp_name'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Некорректное изображение'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $type = 'images';
} elseif (str_starts_with($mime, 'video/')) {
    $type = 'videos';
}

$safeName  = bin2hex(random_bytes(8)) . '.' . $ext;
$baseDir   = __DIR__ . '/uploads';
$targetDir = $baseDir . '/' . $type;

if (!is_dir($targetDir) && !mkdir($targetDir, 0755, true)) {
    http_response_code(500);
    echo json_encode(['error' => 'Не удалось создать папку'], JSON_UNESCAPED_UNICODE);
    exit;
}

$targetPath = $targetDir . '/' . $safeName;
$webPath    = '/uploads/' . $type . '/' . $safeName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'Не удалось сохранить файл'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $stmt = $pdo->prepare("INSERT INTO files (user_id, path, safe_name, orig_name, mime, size, created_at) VALUES (?,?,?,?,?,?,NOW())");
    $stmt->execute([$me, $webPath, $safeName, $origName, $mime, $size]);
} catch (Throwable $e) {
    error_log("files INSERT: " . $e->getMessage());
}

echo json_encode([
    'path'      => $webPath,
    'type'      => $type,
    'mime'      => $mime,
    'name'      => $origName,
    'size'      => $size,
    'safe_name' => $safeName,
], JSON_UNESCAPED_UNICODE);
