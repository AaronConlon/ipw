-- 重置数据库结构
-- 删除所有现有数据
DROP TABLE IF EXISTS password_entries;
DROP TABLE IF EXISTS users;

-- 创建新的用户表，移除role字段，增加新字段
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  password_changed_at TEXT,
  reset_email_sent_at TEXT
);

-- 创建密码条目表
CREATE TABLE password_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL, -- 存储JSON格式的加密数据
  username TEXT, -- 存储JSON格式的加密数据
  password TEXT NOT NULL, -- 存储JSON格式的加密数据
  url TEXT, -- 存储JSON格式的加密数据
  notes TEXT, -- 存储JSON格式的加密数据
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- 创建OTP表用于存储动态口令
CREATE TABLE otps (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  purpose TEXT NOT NULL, -- 'login' 或 'reset_password'
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_password_entries_user_id ON password_entries(user_id);
CREATE INDEX idx_otps_email ON otps(email);
CREATE INDEX idx_otps_email_purpose ON otps(email, purpose);

-- 插入root账号
-- 密码 'root' 的bcrypt哈希值
INSERT INTO users (id, email, password_hash, password_changed_at) VALUES (
  'root-user-id-1234',
  'root@ipw.com',
  '$2b$10$DlHvFjqBoQGQvWOcJjyZJOeWRakUngy2bIWB9a6yvmGEd/sBDaDkK',
  datetime('now')
);