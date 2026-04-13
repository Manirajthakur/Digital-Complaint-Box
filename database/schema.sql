-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_no VARCHAR(20) UNIQUE NULL,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE,
    department VARCHAR(50) NULL,
    year INT NULL,
    role VARCHAR(20) DEFAULT 'guest',
    password VARCHAR(255),
    email_verified INTEGER DEFAULT 0,
    verification_token VARCHAR(100) NULL,
    verification_token_expiry DATETIME NULL,
    status VARCHAR(20) DEFAULT 'active',
    reset_token VARCHAR(100) NULL,
    reset_token_expiry DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Complaints Table
CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    category VARCHAR(50),
    sub_category VARCHAR(50),
    description TEXT,
    priority VARCHAR(20),
    status VARCHAR(30) DEFAULT 'Submitted',
    assigned_to INTEGER NULL,
    image_path VARCHAR(255) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER,
    action TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id)
);

-- Settings Table (Key-Value Store)
CREATE TABLE IF NOT EXISTS settings (
    key VARCHAR(50) PRIMARY KEY,
    value TEXT
);

-- Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(50) UNIQUE
);

-- Staff Permissions Table
CREATE TABLE IF NOT EXISTS staff_permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    permission_type VARCHAR(20), -- 'category' or 'department'
    value VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
