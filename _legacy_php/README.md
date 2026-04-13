# PCCOE Digital Complaint & User Management System

A web-based centralized digital complaint system allowing students, staff, and guests to raise, track, and resolve grievances transparently.

## User Roles
1. **Guest**: Can register but has limited access until approved (or verified).
2. **Student**: Can raise categories of complaints, track status.
3. **Staff**: Can view and resolve assigned complaints.
4. **HOD/Admin**: Full system control, user management, and analytics.

---

## 🛠 Tech Stack
- **Frontend**: HTML5, Tailwind CSS (via CDN), JS
- **Backend**: Native PHP (7.4+)
- **Database**: SQLite (Default) or MySQL (Configurable)
- **Architecture**: MVC-lite

---

## 🚀 Setup Instructions

### Prerequisites
- PHP 7.4 or higher
- PDO Extension (usually enabled by default)
- SQLite3 or MySQL

### 1. Database Initialization
You can run the setup script to create the database tables and seed the initial Admin account.

**Option A: Via CLI (if PHP is in PATH)**
```bash
php database/setup.php
```

**Option B: Via Browser**
1. Start the PHP server (see below)
2. Navigate to `http://localhost:8000/../database/setup.php`  
   *(Note: You might need to adjust the path depending on your document root, or simply open the file if running XAMPP)*
3. **Easiest**: Just ensure `database/database.sqlite` is writable. The app attempts to connect automatically.

### 2. Running the Application

**Using PHP Built-in Server (Recommended for Dev)**
Run the following command in the **root** of the project:
```bash
php -S localhost:8000 -t public
```
Then visit: `http://localhost:8000`

**Using XAMPP**
1. Copy the `CEP` folder to `htdocs`.
2. Visit `http://localhost/CEP/public/`.
3. If using MySQL:
   - Create a database `pccoe_complaints`
   - Import `database/schema.sql`
   - Edit `config/database.php` to switch driver to `mysql`.

---

## 🔑 Default Credentials
- **Admin Email**: `admin@pccoe.edu.in`
- **Password**: `admin123`

---

## 📂 Project Structure
```
CEP/
├── config/         # Database configuration
├── database/       # SQL Schema & SQLite file
├── public/         # Index.php (Router) & Assets
├── src/            # PHP Classes (User, Auth, Complaint)
├── templates/      # HTML Views (Login, Dashboard, etc.)
└── README.md
```

## 📝 Features Implemented
- **Dynamic RBAC**: Admin can change roles instantly.
- **Bulk Upload**: Admin can validly bulk import students via CSV.
- **Secure Auth**: Password hashing and session management.
- **Interactive Dashboard**: Different views for Students vs Staff vs Admin.
