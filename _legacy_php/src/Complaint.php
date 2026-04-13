<?php
class Complaint {
    private $db;

    public function __construct($dbConnection) {
        $this->db = $dbConnection;
    }

    public function create($userId, $category, $sub_category, $description, $priority) {
        $sql = "INSERT INTO complaints (user_id, category, sub_category, description, priority) VALUES (?, ?, ?, ?, ?)";
        $stmt = $this->db->prepare($sql);
        try {
            $stmt->execute([$userId, $category, $sub_category, $description, $priority]);
            return ['success' => true, 'message' => 'Complaint submitted successfully'];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Error: ' . $e->getMessage()];
        }
    }

    public function getAll($filters = []) {
        $sql = "SELECT c.*, u.name as user_name, u.department as user_dept, staff.name as assigned_staff 
                FROM complaints c 
                LEFT JOIN users u ON c.user_id = u.id 
                LEFT JOIN users staff ON c.assigned_to = staff.id";
        
        $where = [];
        $params = [];
        
        if (!empty($filters['status'])) {
            $where[] = "c.status = ?";
            $params[] = $filters['status'];
        }
        
        if (!empty($filters['user_id'])) { // For user specific view
            $where[] = "c.user_id = ?";
            $params[] = $filters['user_id'];
        }

        if (!empty($filters['assigned_to'])) { // For staff
            $where[] = "c.assigned_to = ?";
            $params[] = $filters['assigned_to'];
        }

        if (!empty($where)) {
            $sql .= " WHERE " . implode(" AND ", $where);
        }
        
        $sql .= " ORDER BY c.created_at DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function updateStatus($id, $status, $assignedTo = null) {
        $sql = "UPDATE complaints SET status = ?";
        $params = [$status];
        
        if ($assignedTo !== null) {
            $sql .= ", assigned_to = ?";
            $params[] = $assignedTo;
        }
        
        $sql .= " WHERE id = ?";
        $params[] = $id;

        $stmt = $this->db->prepare($sql);
        return $stmt->execute($params);
    }
    
    public function getStatistics() {
        $stats = [
            'total' => 0,
            'pending' => 0,
            'resolved' => 0
        ];
        
        $stats['total'] = $this->db->query("SELECT count(*) FROM complaints")->fetchColumn();
        $stats['pending'] = $this->db->query("SELECT count(*) FROM complaints WHERE status != 'Resolved'")->fetchColumn();
        $stats['resolved'] = $this->db->query("SELECT count(*) FROM complaints WHERE status = 'Resolved'")->fetchColumn();
        
        return $stats;
    }
}
