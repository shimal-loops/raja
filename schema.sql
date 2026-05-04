CREATE TABLE IF NOT EXISTS jewelry_items (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    image_path LONGTEXT,
    preview_url LONGTEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_fittings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_name VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    user_phone VARCHAR(50),
    original_portrait_path VARCHAR(255),
    fitting_result_path VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS managers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) UNIQUE,
    google_id VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255) NULL,
    status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default manager: admin / admin123
INSERT IGNORE INTO managers (username, password_hash, status)
VALUES ('admin', '$2y$10$P7OszmOayMShuQT9ym/Qtg.M0eyksHiJhVOru5Hy', 'APPROVED');

-- Dummy User: shimal / shimal123
INSERT IGNORE INTO managers (username, password_hash, status)
VALUES ('shimal', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'APPROVED');

-- Dummy User: loops_manager / loops123
INSERT IGNORE INTO managers (username, password_hash, status)
VALUES ('loops_manager', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'APPROVED');

-- Dummy User: guest_admin / guest123
INSERT IGNORE INTO managers (username, password_hash, status)
VALUES ('guest_admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'APPROVED');
