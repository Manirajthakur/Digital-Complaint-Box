<?php

class Database {
    private $pdo;

    public function __construct() {
        // Configuration
        $db_driver = getenv('DB_DRIVER') ?: 'sqlite'; // 'sqlite' or 'mysql'
        
        // MySQL Config
        $db_host = getenv('DB_HOST') ?: 'localhost';
        $db_name = getenv('DB_NAME') ?: 'pccoe_complaints';
        $db_user = getenv('DB_USER') ?: 'root';
        $db_pass = getenv('DB_PASS') ?: '';

        // SQLite Config (Path relative to this file)
        $sqlite_path = __DIR__ . '/../database/database.sqlite';

        try {
            if ($db_driver === 'mysql') {
                $dsn = "mysql:host=$db_host;dbname=$db_name;charset=utf8mb4";
                $this->pdo = new PDO($dsn, $db_user, $db_pass);
            } else {
                // Ensure the database file exists or is created
                $this->pdo = new PDO("sqlite:" . $sqlite_path);
            }
            
            $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $this->pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            
            // Enable foreign keys for SQLite
            if ($db_driver === 'sqlite') {
                $this->pdo->exec("PRAGMA foreign_keys = ON;");
            }

        } catch (PDOException $e) {
            die("Database Connection Failed: " . $e->getMessage());
        }
    }

    public function getConnection() {
        return $this->pdo;
    }
}
