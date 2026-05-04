<?php
require_once 'db_config.php';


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

$rawData = file_get_contents('php://input');
$data = json_decode($rawData, true);

if (!$data) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error', 
        'error' => 'Invalid JSON input', 
        'details' => json_last_error_msg()
    ]);
    exit;
}

try {
    $base64 = $data['image']['base64'];
    $previewUrl = $data['image']['previewUrl'];

    // Define assets directory for production
    $assetsDir = '../jewelry_assets';
    if (!is_dir($assetsDir)) {
        mkdir($assetsDir, 0755, true);
    }

    // Save base64 as a file for better performance
    $fileName = 'jewelry_' . $data['id'] . '_' . time() . '.jpg';
    $filePath = $assetsDir . '/' . $fileName;
    $relativePath = 'jewelry_assets/' . $fileName;

    if (preg_match('/^data:image\/(\w+);base64,/', $base64, $type)) {
        $imgData = base64_decode(substr($base64, strpos($base64, ',') + 1));
        if ($imgData !== false) {
            file_put_contents($filePath, $imgData);
            $previewUrl = $relativePath;
        }
    }

    $refRelativePath = null;
    $refPreviewUrl = null;

    if (isset($data['referenceImage']) && $data['referenceImage']) {
        $refBase64 = $data['referenceImage']['base64'];
        $refPreviewUrl = $data['referenceImage']['previewUrl'];
        if ($refBase64 && preg_match('/^data:image\/(\w+);base64,/', $refBase64, $type)) {
            $refFileName = 'jewelry_ref_' . $data['id'] . '_' . time() . '.jpg';
            $refFilePath = $assetsDir . '/' . $refFileName;
            $refRelativePath = 'jewelry_assets/' . $refFileName;
            $refImgData = base64_decode(substr($refBase64, strpos($refBase64, ',') + 1));
            if ($refImgData !== false) {
                file_put_contents($refFilePath, $refImgData);
                $refPreviewUrl = $refRelativePath;
            }
        }
    }

    // Optimization: Stop storing massive base64 in the DB.
    // Insert with the new image_path column.
    $stmt = $pdo->prepare('INSERT INTO jewelry_items (id, name, category, image_path, preview_url, reference_path, reference_url) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([
        $data['id'],
        $data['name'],
        $data['category'],
        $relativePath, // Save filename/path to DB
        $previewUrl,
        $refRelativePath,
        $refPreviewUrl
    ]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Item added successfully',
        'id' => $data['id'],
        'preview_url' => $previewUrl
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'error' => 'Database failure: ' . $e->getMessage(),
        'code' => $e->getCode(),
        'info' => $pdo->errorInfo()
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'error' => 'Server error: ' . $e->getMessage()
    ]);
}
?>
