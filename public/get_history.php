<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();

$room_id  = (int)($_GET['room_id'] ?? 0);
$limit    = (int)($_GET['limit'] ?? 10);
$beforeId = isset($_GET['before_id']) && $_GET['before_id'] !== '' ? (int)$_GET['before_id'] : null;

if (!$room_id) { echo json_encode(['messages'=>[], 'has_more'=>false]); exit; }
if ($limit < 1 || $limit > 50) $limit = 10;

try {
    // проверка доступа
    $stmt = $pdo->prepare("SELECT user1_id, user2_id, is_group FROM rooms WHERE id = ?");
    $stmt->execute([$room_id]);
    $room = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$room) {
        http_response_code(404);
        echo json_encode(['error' => 'Комната не найдена'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ((int)$room['is_group'] === 1) {
        $stmtMember = $pdo->prepare("SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?");
        $stmtMember->execute([$room_id, $me]);
        if (!$stmtMember->fetch()) {
            http_response_code(403);
            echo json_encode(['error' => 'Нет доступа к группе'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    } else {
        if ($me !== (int)$room['user1_id'] && $me !== (int)$room['user2_id']) {
            http_response_code(403);
            echo json_encode(['error' => 'Нет доступа'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $fetchLimit = $limit + 1;
    $sql = "SELECT m.id, m.text, m.created_at, m.forwarded_time, m.forwarded_from_id, 
               m.forwarded_first_name, m.forwarded_last_name, m.forwarded_messages,
               m.user_id AS from_user_id, m.room_id, m.is_read, m.file_paths,
               u.first_name, u.last_name, u.avatar_path
        FROM messages m 
        JOIN users u ON m.user_id = u.id
        WHERE m.room_id = :room_id";
    if ($beforeId !== null) $sql .= " AND m.id < :before_id";
    $sql .= " ORDER BY m.id DESC LIMIT :limit";

    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':room_id', $room_id, PDO::PARAM_INT);
    if ($beforeId !== null) $stmt->bindValue(':before_id', $beforeId, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $fetchLimit, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $has_more = count($rows) > $limit;
    if ($has_more) array_pop($rows);
    $rows = array_reverse($rows);

    $result = array_map(function($row) {
        $filePaths = null;
        if ($row['file_paths']) { $d = json_decode($row['file_paths'], true); if (is_array($d)) $filePaths = $d; }
        $type = !empty($filePaths) ? 'file_batch_with_text' : 'message';
        
        // Берем время из created_at
        $time = $row['created_at'] ? date('H:i', strtotime($row['created_at'])) : '00:00';
        
        // Если это пересланное сообщение, берем время из forwarded_time
        $forwardedTime = null;
        if ($row['forwarded_time']) {
            $forwardedTime = date('H:i', strtotime($row['forwarded_time']));
        }
$forwardedMessages = !empty($row['forwarded_messages'])
            ? json_decode($row['forwarded_messages'], true)
            : null;

        $username = trim(($row['first_name'] ?? '').' '.($row['last_name'] ?? '')) ?: 'Пользователь';
        return [
            'id'                   => (int)$row['id'],
            'text'                 => $row['text'] ?? '',
            'type'                 => $type,
            'from'                 => (int)$row['from_user_id'],
            'room_id'              => (int)$row['room_id'],
            'is_read'              => (int)$row['is_read'],
            'username'             => $username,
            'avatar_path'          => $row['avatar_path'], 
            'time'                 => $time, 
            'file_paths'           => $filePaths,
            'forwarded_messages'   => $forwardedMessages, // <-- добавили в ответ
            'forwarded_from_id'    => $row['forwarded_from_id'] ? (int)$row['forwarded_from_id'] : null,
            'forwarded_time'       => $forwardedTime,
            'forwarded_first_name' => $row['forwarded_first_name'],
            'forwarded_last_name'  => $row['forwarded_last_name'],
        ];
    }, $rows);

    echo json_encode(['messages'=>$result, 'has_more'=>$has_more], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    error_log('get_history: '.$e->getMessage());
    http_response_code(500); echo json_encode(['error'=>'Internal']);
}
