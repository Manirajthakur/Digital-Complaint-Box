<?php
require_once __DIR__ . '/../config/database.php';

try {
    $db = new Database();
    $conn = $db->getConnection();

    $schema = file_get_contents(__DIR__ . '/schema.sql');
    
    // Split by semicolon to execute multiple queries if needed (PDO sometimes prefers single)
    // But for SQLite simple execution usually works or use exec.
    $conn->exec($schema);
    
    echo "Database initialized successfully.\n";

    // Seed Admin User
    $password = password_hash('admin123', PASSWORD_DEFAULT);
    $check = $conn->query("SELECT count(*) FROM users WHERE email = 'admin@pccoe.edu.in'")->fetchColumn();
    
    if ($check == 0) {
        $stmt = $conn->prepare("INSERT INTO users (name, email, role, password, status, email_verified) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute(['System Admin', 'admin@pccoe.edu.in', 'admin', $password, 'active', 1]);
        echo "Admin user created: admin@pccoe.edu.in / admin123\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
