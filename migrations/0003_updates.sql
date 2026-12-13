-- Hàng chờ duyệt nội dung do AI soạn từ nguồn bên ngoài (PubMed…)
CREATE TABLE IF NOT EXISTS update_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  topic TEXT NOT NULL,
  kind TEXT NOT NULL,
  level TEXT NOT NULL,
  title TEXT NOT NULL,
  authors TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL DEFAULT '',
  year INTEGER NOT NULL,
  url TEXT NOT NULL,
  summary_vi TEXT NOT NULL,
  related_article_slug TEXT,
  update_paragraph_vi TEXT NOT NULL,
  flags TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_at TEXT,
  UNIQUE (source, external_id)
);
CREATE INDEX IF NOT EXISTS idx_queue_status ON update_queue(status, created_at DESC);

-- Đoạn "Cập nhật mới" đã duyệt, hiển thị trong bài liên quan
CREATE TABLE IF NOT EXISTS article_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_slug TEXT NOT NULL,
  paragraph_vi TEXT NOT NULL,
  source_url TEXT NOT NULL,
  level TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_article_updates ON article_updates(article_slug, created_at DESC);

-- Nhật ký mọi quyết định của quản trị
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
