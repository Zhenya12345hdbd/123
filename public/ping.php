<?php
header('Content-Type: application/json; charset=utf-8');
require 'db.php';
require 'auth.php';

$me = requireAuth(); // проверяет сессию и автоматически продлевает её на сервере
echo json_encode(['ok' => true, 'user_id' => $me]);
