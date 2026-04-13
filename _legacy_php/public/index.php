<?php
session_start();

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../src/Auth.php';
require_once __DIR__ . '/../src/Complaint.php';
require_once __DIR__ . '/../src/User.php';

// Initialize DB and Auth
$dbFactory = new Database();
$pdo = $dbFactory->getConnection();
$auth = new Auth($pdo);
$complaintObj = new Complaint($pdo);
$userObj = new User($pdo);

// Basic Router
$page = $_GET['page'] ?? 'landing';

// Helpers
function redirect($url) {
    header("Location: $url");
    exit();
}

// Handle Actions (POST)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    
    if ($action === 'login') {
        $result = $auth->login($_POST['email'], $_POST['password']);
        if ($result['success']) {
            redirect('index.php?page=dashboard');
        } else {
            $error = $result['message'];
        }
    }
    
    if ($action === 'register') {
        $result = $auth->register($_POST['name'], $_POST['email'], $_POST['password'], 'guest');
        if ($result['success']) {
            $success = $result['message'];
            $page = 'login';
        } else {
            $error = $result['message'];
        }
    }

    if ($action === 'submit_complaint') {
        if (!$auth->isLoggedIn()) redirect('index.php?page=login');
        
        $result = $complaintObj->create(
            $_SESSION['user_id'], 
            $_POST['category'], 
            $_POST['sub_category'], 
            $_POST['description'], 
            $_POST['priority']
        );
        
        if ($result['success']) {
            $success = "Complaint submitted successfully!";
        } else {
            $error = $result['message'];
        }
    }

    if ($action === 'update_status' && $_SESSION['role'] !== 'student' && $_SESSION['role'] !== 'guest') {
         $auth->requireRole(['admin', 'staff', 'hod']);
         $complaintObj->updateStatus($_POST['complaint_id'], $_POST['status']);
         redirect('index.php?page=dashboard');
    }

    if ($action === 'change_role') {
        $auth->requireRole('admin');
        $userObj->updateUserRole($_POST['user_id'], $_POST['role']);
        redirect('index.php?page=users');
    }

    if ($action === 'bulk_upload') {
        $auth->requireRole('admin');
        if (isset($_FILES['csv_file']) && $_FILES['csv_file']['error'] == 0) {
            $result = $userObj->bulkUpload($_FILES['csv_file']['tmp_name']);
            if ($result['success']) {
                $success = $result['message'];
                if (!empty($result['errors'])) {
                    $error = "Errors: " . implode(", ", $result['errors']);
                }
            } else {
                $error = $result['message'];
            }
        }
    }
}

// Logout
if ($page === 'logout') {
    $auth->logout();
    redirect('index.php?page=login');
}

// Page Rendering
include __DIR__ . '/../templates/header.php';

switch ($page) {
    case 'login':
        include __DIR__ . '/../templates/login.php';
        break;
    case 'register':
        include __DIR__ . '/../templates/register.php';
        break;
    case 'dashboard':
        if (!$auth->isLoggedIn()) redirect('index.php?page=login');
        include __DIR__ . '/../templates/dashboard.php';
        break;
    case 'new_complaint':
        if (!$auth->isLoggedIn()) redirect('index.php?page=login');
        include __DIR__ . '/../templates/new_complaint.php';
        break;
    case 'users':
        if (!$auth->isLoggedIn() || $_SESSION['role'] !== 'admin') redirect('index.php?page=login');
        include __DIR__ . '/../templates/users.php';
        break;
    default:
        include __DIR__ . '/../templates/landing.php';
        break;
}

include __DIR__ . '/../templates/footer.php';
