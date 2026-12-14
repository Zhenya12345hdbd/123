<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();

try {
    $stmt = $pdo->prepare("
        SELECT DISTINCT
            r.id, 
            r.group_name,
            r.user1_id AS creator_id,
            (SELECT COUNT(*) FROM room_members WHERE room_id = r.id) AS total_members,
            (SELECT GROUP_CONCAT(u.first_name, ' ', u.last_name SEPARATOR ', ') 
             FROM room_members rm2 
             JOIN users u ON rm2.user_id = u.id 
             WHERE rm2.room_id = r.id AND rm2.user_id != ?) AS members_names
        FROM rooms r
        JOIN room_members rm ON r.id = rm.room_id
        WHERE rm.user_id = ? AND r.is_group = 1
        ORDER BY r.id DESC
    ");
    $stmt->execute([$me, $me]);
    $groups = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $stmtAvatars = $pdo->prepare("
        SELECT u.avatar_path 
        FROM room_members rm
        JOIN users u ON rm.user_id = u.id
        WHERE rm.room_id = ?
        ORDER BY (u.avatar_path IS NOT NULL AND u.avatar_path != '') DESC
        LIMIT 4
    ");

    $stmtMemberIds = $pdo->prepare("SELECT user_id FROM room_members WHERE room_id = ?");

    $result = array_map(function($g) use ($stmtAvatars, $stmtMemberIds) {
        $stmtAvatars->execute([$g['id']]);
        $avatars = $stmtAvatars->fetchAll(PDO::FETCH_COLUMN);

        $stmtMemberIds->execute([$g['id']]);
        $memberIds = array_map('intval', $stmtMemberIds->fetchAll(PDO::FETCH_COLUMN));

        return [
            'id'             => (int)$g['id'],
            'name'           => $g['group_name'],
            'creator_id'     => (int)$g['creator_id'],
            'members_count'  => (int)$g['total_members'],
            'members_names'  => $g['members_names'],
            'member_avatars' => $avatars,
            'member_ids'     => $memberIds,
        ];
    }, $groups);

    echo json_encode($result, JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log("get_groups error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сервера'], JSON_UNESCAPED_UNICODE);
}
