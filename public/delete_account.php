<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth();

try {
    $pdo->beginTransaction();

    // 1. Убираем $me из JSON-списка friends у всех его друзей
    $stmt = $pdo->prepare("SELECT friends FROM users WHERE id = ?");
    $stmt->execute([$me]);
    $myFriendsJson = $stmt->fetchColumn();
    $myFriends = $myFriendsJson ? json_decode($myFriendsJson, true) : [];

    if (is_array($myFriends)) {
        foreach ($myFriends as $fId) {
            $fId = (int)$fId;
            if (!$fId) continue;

            $fStmt = $pdo->prepare("SELECT friends FROM users WHERE id = ? FOR UPDATE");
            $fStmt->execute([$fId]);
            $fJson = $fStmt->fetchColumn();
            if ($fJson) {
                $fList = json_decode($fJson, true);
                if (is_array($fList)) {
                    $updatedList = array_values(array_filter(
                        array_map('intval', $fList),
                        fn($id) => $id !== $me
                    ));
                    $upd = $pdo->prepare("UPDATE users SET friends = ? WHERE id = ?");
                    $upd->execute([json_encode($updatedList), $fId]);
                }
            }
        }
    }

    // 2. Удаляем заявки в друзья с участием пользователя (если таблица существует)
    try {
        $reqStmt = $pdo->prepare("DELETE FROM friend_requests WHERE sender_id = ? OR receiver_id = ?");
        $reqStmt->execute([$me, $me]);
    } catch (Throwable $e) {
        // Игнорируем, если таблица заявок называется иначе
    }

    // 3. Удаляем пользователя из групповых чатов
    try {
        $rmStmt = $pdo->prepare("DELETE FROM room_members WHERE user_id = ?");
        $rmStmt->execute([$me]);
    } catch (Throwable $e) {
    }

    // 4. Находим личные комнаты пользователя и удаляем их вместе с сообщениями
    $stmt = $pdo->prepare("SELECT id FROM rooms WHERE user1_id = ? OR user2_id = ?");
    $stmt->execute([$me, $me]);
    $rooms = array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));

    if (!empty($rooms)) {
        $roomIds = implode(',', $rooms);
        $pdo->exec("DELETE FROM messages WHERE room_id IN ($roomIds)");
        $pdo->exec("DELETE FROM rooms WHERE id IN ($roomIds)");
    }

    // 5. Удаляем самого пользователя из users
    $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
    $stmt->execute([$me]);

    $pdo->commit();

    // 6. Очищаем сессию и куку
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }
    session_destroy();

    echo json_encode(['success' => true], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("delete_account error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Не удалось удалить аккаунт'], JSON_UNESCAPED_UNICODE);
}
