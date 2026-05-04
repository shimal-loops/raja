<?php
require_once 'db_config.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$body = json_decode(file_get_contents('php://input'), true);
$category = $body['category'] ?? '';
$enabled  = isset($body['enabled']) ? (bool)$body['enabled'] : true;

$valid = ['NECKLACE', 'PENDANT', 'EARRINGS', 'BRACELET', 'BANGLE', 'RINGS', 'PRIVATE_UPLOAD'];
if (!in_array($category, $valid)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid category']);
    exit;
}

if (!$pdo) {
    http_response_code(500);
    echo json_encode(['error' => 'Database unavailable']);
    exit;
}

$stmt = $pdo->prepare(
    "INSERT INTO category_settings (category, is_enabled) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE is_enabled = VALUES(is_enabled)"
);
$stmt->execute([$category, $enabled ? 1 : 0]);
echo json_encode(['success' => true]);
