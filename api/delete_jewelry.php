<?php
require_once 'db_config.php';


$id = $_GET['id'] ?? null;

// Set error reporting to catch everything
error_reporting(E_ALL);
ini_set('display_errors', 0); // Don't output raw errors to break JSON

header('Content-Type: application/json');

if ($dbError) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error', 
        'error' => 'Database connection failed: ' . $dbError
    ]);
    exit;
}

if (!isset($_GET['id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'ID is required']);
    exit;
}

try {
    // 1. Fetch path to delete file from disk
    $stmt = $pdo->prepare('SELECT image_path FROM jewelry_items WHERE id = ?');
    $stmt->execute([$id]);
    $item = $stmt->fetch();

    if ($item && !empty($item['image_path'])) {
        $filePath = '../public/' . $item['image_path'];
        if (file_exists($filePath)) {
            unlink($filePath);
        }
    }

    // 2. Delete database entry
    $stmt = $pdo->prepare('DELETE FROM jewelry_items WHERE id = ?');
    $stmt->execute([$id]);
    echo json_encode(['message' => 'Item and its asset deleted successfully']);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
