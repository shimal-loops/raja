<?php
require_once 'db_config.php';
header('Content-Type: application/json');

$allCategories = ['NECKLACE', 'PENDANT', 'EARRINGS', 'BRACELET', 'BANGLE', 'RINGS', 'PRIVATE_UPLOAD'];

if (!$pdo) {
    $result = [];
    foreach ($allCategories as $cat) $result[$cat] = true;
    echo json_encode($result);
    exit;
}

$pdo->exec("CREATE TABLE IF NOT EXISTS category_settings (
    category VARCHAR(50) PRIMARY KEY,
    is_enabled TINYINT(1) NOT NULL DEFAULT 1
)");

$stmt = $pdo->prepare("INSERT IGNORE INTO category_settings (category, is_enabled) VALUES (?, 1)");
foreach ($allCategories as $cat) $stmt->execute([$cat]);

$rows = $pdo->query("SELECT category, is_enabled FROM category_settings")->fetchAll();
$result = [];
foreach ($rows as $row) $result[$row['category']] = (bool)$row['is_enabled'];
echo json_encode($result);
