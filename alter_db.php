<?php
require_once 'api/db_config.php';

try {
    $pdo->exec("ALTER TABLE jewelry_items ADD COLUMN reference_path VARCHAR(255) NULL, ADD COLUMN reference_url TEXT NULL");
    echo "Columns added successfully";
} catch (PDOException $e) {
    if (strpos($e->getMessage(), 'Duplicate column name') !== false) {
        echo "Columns already exist";
    } else {
        echo "Error: " . $e->getMessage();
    }
}
?>
