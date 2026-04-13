-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- SQLite uses INTEGER PRIMARY KEY for autoinc
    roll_no VARCHAR(20) UNIQUE NULL,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE,
    department VARCHAR(50) NULL,
    year INT NULL,
    role VARCHAR(20) DEFAULT 'guest', -- ENUM not strictly supported in SQLite, simplified to VARCHAR
    password VARCHAR(255),
    email_verified BOOLEAN DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Complaints Table
CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INT,
    category VARCHAR(50),
    sub_category VARCHAR(50),
    description TEXT,
    priority VARCHAR(20),
    status VARCHAR(30) DEFAULT 'Submitted',
    assigned_to INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INT,
    action TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id)
);

-- Note: user_id and assigned_to are INT. In MySQL schema they were INT. 
-- In SQLite INTEGER is used for Primary Key, but INT is fine for columns.
