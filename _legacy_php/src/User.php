<?php
class User {
    private $db;

    public function __construct($dbConnection) {
        $this->db = $dbConnection;
    }

    public function getAllUsers() {
        $stmt = $this->db->query("SELECT * FROM users ORDER BY created_at DESC");
        return $stmt->fetchAll();
    }

    public function updateUserRole($id, $role) {
        // Validate role
        $allowedRoles = ['guest', 'student', 'staff', 'hod', 'admin'];
        if (!in_array($role, $allowedRoles)) {
            return false;
        }

        $stmt = $this->db->prepare("UPDATE users SET role = ? WHERE id = ?");
        return $stmt->execute([$role, $id]);
    }
    
    public function bulkUpload($filePath) {
        $handle = fopen($filePath, "r");
        if ($handle === FALSE) return ['success' => false, 'message' => 'Cannot open file'];

        $header = fgetcsv($handle); // Skip header: roll_no,name,email,department,year,role
        
        $successCount = 0;
        $errors = [];
        
        $sql = "INSERT INTO users (roll_no, name, email, department, year, role, password, status, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0)";
        $stmt = $this->db->prepare($sql);

        while (($data = fgetcsv($handle)) !== FALSE) {
            // Basic validation
            if (count($data) < 6) continue;
            
            $roll_no = $data[0];
            $name = $data[1];
            $email = $data[2];
            $dept = $data[3];
            $year = $data[4];
            $role = strtolower($data[5]);
            
            // Generate temporary password (e.g., roll_no or 'password')
            // In real app, email this.
            $tempPass = password_hash('pccoe123', PASSWORD_DEFAULT); 
            
            try {
                $stmt->execute([$roll_no, $name, $email, $dept, $year, $role, $tempPass]);
                $successCount++;
            } catch (PDOException $e) {
                $errors[] = "Failed for $email: " . $e->getMessage();
            }
        }
        
        fclose($handle);
        
        return [
            'success' => true, 
            'message' => "Imported $successCount users.", 
            'errors' => $errors
        ];
    }
}
