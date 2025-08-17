-- 更新密码条目表结构，使其与 macOS 密码导出 CSV 格式一致
-- 删除旧表重新创建以确保字段一致

DROP TABLE IF EXISTS password_entries;

-- 创建新的密码条目表
CREATE TABLE password_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  group_name TEXT DEFAULT 'Default', -- 分组名称
  title TEXT NOT NULL, -- 存储JSON格式的加密数据
  url TEXT, -- 存储JSON格式的加密数据
  username TEXT, -- 存储JSON格式的加密数据
  password TEXT NOT NULL, -- 存储JSON格式的加密数据
  notes TEXT, -- 存储JSON格式的加密数据
  otpauth TEXT, -- 存储JSON格式的加密数据，用于 OTP 认证
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- 创建分组表
CREATE TABLE password_groups (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  UNIQUE(user_id, name)
);

-- 插入默认分组
INSERT INTO password_groups (id, user_id, name) 
SELECT 
  'default-' || id,
  id,
  'Default'
FROM users;

-- 创建索引
CREATE INDEX idx_password_entries_user_id ON password_entries(user_id);
CREATE INDEX idx_password_entries_group ON password_entries(group_name);
CREATE INDEX idx_password_groups_user_id ON password_groups(user_id);