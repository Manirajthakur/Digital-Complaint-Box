<?php
class Auth {
    private $db;

    public function __construct($dbConnection) {
        $this->db = $dbConnection;
    }

    public function register($name, $email, $password, $role = 'guest', $roll_no = null, $department = null) {
        // Check if email exists
        $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            return ['success' => false, 'message' => 'Email already registered'];
        }

        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        
        $sql = "INSERT INTO users (name, email, password, role, roll_no, department, status, email_verified) VALUES (?, ?, ?, ?, ?, ?, 'active', 0)";
        $stmt = $this->db->prepare($sql);
        
        try {
            $stmt->execute([$name, $email, $passwordHash, $role, $roll_no, $department]);
            return ['success' => true, 'message' => 'Registration successful! Please login.'];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Registration failed: ' . $e->getMessage()];
        }
    }

    public function login($email, $password) {
        $stmt = $this->db->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password'])) {
            if ($user['status'] !== 'active') {
                return ['success' => false, 'message' => 'Account is inactive.'];
            }
            
            // Set Session
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['role'] = $user['role'];
            $_SESSION['name'] = $user['name'];
            $_SESSION['email'] = $user['email'];
            
            return ['success' => true, 'redirect' => 'dashboard.php'];
        }
        
        return ['success' => false, 'message' => 'Invalid credentials'];
    }

    public function isLoggedIn() {
        return isset($_SESSION['user_id']);
    }

    public function logout() {
        session_destroy();
    }

    public function requireRole($roles) {
        if (!is_array($roles)) {
            $roles = [$roles];
        }
        if (!$this->isLoggedIn() || !in_array($_SESSION['role'], $roles)) {
            header('Location: login.php');
            exit();
        }
    }
}
