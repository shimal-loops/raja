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

$data = json_decode(file_get_contents('php://input'), true);

if (!$data || !isset($data['id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid data provided']);
    exit;
}

try {
    $updates = [];
    $params = [];
    
    if (isset($data['name'])) {
        $updates[] = 'name = ?';
        $params[] = $data['name'];
    }
    
    if (isset($data['category'])) {
        $updates[] = 'category = ?';
        $params[] = $data['category'];
    }


    
    if (isset($data['image']['base64'])) {
        $base64 = $data['image']['base64'];

        // Save as file
        $assetsDir = '../jewelry_assets';
        if (!is_dir($assetsDir)) {
            mkdir($assetsDir, 0777, true);
        }
        $fileName = 'jewelry_' . $data['id'] . '_' . time() . '.jpg';
        $filePath = $assetsDir . '/' . $fileName;
        $relativePath = 'jewelry_assets/' . $fileName;

        if (preg_match('/^data:image\/(\w+);base64,/', $base64, $type)) {
            $imgData = base64_decode(substr($base64, strpos($base64, ',') + 1));
            if ($imgData !== false) {
                file_put_contents($filePath, $imgData);
                $updates[] = 'image_path = ?';
                $params[] = $relativePath;
                $updates[] = 'preview_url = ?';
                $params[] = $relativePath;
            }
        }
    } else if (isset($data['image']['previewUrl'])) {
        $updates[] = 'preview_url = ?';
        $params[] = $data['image']['previewUrl'];
    }

    if (isset($data['referenceImage'])) {
        if (isset($data['referenceImage']['base64']) && !empty($data['referenceImage']['base64'])) {
            $refBase64 = $data['referenceImage']['base64'];
            
            $assetsDir = '../jewelry_assets';
            if (!is_dir($assetsDir)) {
                mkdir($assetsDir, 0777, true);
            }
            $refFileName = 'jewelry_ref_' . $data['id'] . '_' . time() . '.jpg';
            $refFilePath = $assetsDir . '/' . $refFileName;
            $refRelativePath = 'jewelry_assets/' . $refFileName;

            if (preg_match('/^data:image\/(\w+);base64,/', $refBase64, $type)) {
                $refImgData = base64_decode(substr($refBase64, strpos($refBase64, ',') + 1));
                if ($refImgData !== false) {
                    file_put_contents($refFilePath, $refImgData);
                    $updates[] = 'reference_path = ?';
                    $params[] = $refRelativePath;
                    $updates[] = 'reference_url = ?';
                    $params[] = $refRelativePath;
                }
            }
        } else if (isset($data['referenceImage']['previewUrl'])) {
            $updates[] = 'reference_url = ?';
            $params[] = $data['referenceImage']['previewUrl'];
        }
    }
    
    if (empty($updates)) {
        http_response_code(400);
        echo json_encode(['error' => 'No fields to update']);
        exit;
    }
    
    // Add ID to params
    $params[] = $data['id'];
    
    $sql = 'UPDATE jewelry_items SET ' . implode(', ', $updates) . ' WHERE id = ?';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    
    if ($stmt->rowCount() > 0) {
        echo json_encode(['message' => 'Item updated successfully']);
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'Item not found']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
