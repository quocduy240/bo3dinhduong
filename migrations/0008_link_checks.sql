-- Kết quả kiểm tra đường dẫn định kỳ ngày 1 hằng tháng (HEAD URL trong refs và content_html)
CREATE TABLE IF NOT EXISTS link_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_type TEXT NOT NULL CHECK (source_type IN ('ref', 'article')),
  source_id TEXT NOT NULL,
  source_title TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  status_code INTEGER,
  ok INTEGER NOT NULL DEFAULT 0,
  error TEXT NOT NULL DEFAULT '',
  checked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (source_type, source_id, url)
);
CREATE INDEX IF NOT EXISTS idx_link_checks_ok ON link_checks(ok, checked_at DESC);

-- Đánh dấu bài viết có updated_at quá 12 tháng cần rà soát lại
ALTER TABLE articles ADD COLUMN needs_review INTEGER NOT NULL DEFAULT 0;
