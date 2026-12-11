<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();

if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'Файл не загружен'], JSON_UNESCAPED_UNICODE);
    exit;
}

$originalName = $_FILES['file']['name'];
$tmpName      = $_FILES['file']['tmp_name'];
$ext          = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
$mimeType     = mime_content_type($tmpName) ?: '';

// Проверяем, что это голосовое сообщение или аудиофайл
$isVoice = str_starts_with($originalName, 'voice_');
$audioExts = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'opus'];
$videoExts = ['mp4', 'webm', 'mov', 'avi'];
$imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'];

if ($isVoice || in_array($ext, $audioExts, true) || str_starts_with($mimeType, 'audio/')) {
    $fileType = 'audio';
    $subDir   = 'audio';
} elseif (in_array($ext, $videoExts, true) || str_starts_with($mimeType, 'video/')) {
    $fileType = 'videos';
    $subDir   = 'videos';
} elseif (in_array($ext, $imageExts, true) || str_starts_with($mimeType, 'image/')) {
    $fileType = 'images';
    $subDir   = 'images';
} else {
    $fileType = 'files';
    $subDir   = 'files';
}

$uploadDir = __DIR__ . '/uploads/' . $subDir;
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$safeExt  = $ext ?: ($fileType === 'audio' ? 'webm' : 'bin');
$fileName = uniqid($fileType . '_', true) . '.' . $safeExt;
$fullPath = $uploadDir . '/' . $fileName;

if (!move_uploaded_file($tmpName, $fullPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сохранения файла'], JSON_UNESCAPED_UNICODE);
    exit;
}

// Возвращаем путь и тип в формате, который ждёт фронтенд
echo json_encode([
    'path' => '/uploads/' . $subDir . '/' . $fileName,
    'type' => $fileType,
    'name' => $originalName,
], JSON_UNESCAPED_UNICODE);
