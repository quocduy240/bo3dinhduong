-- Bài viết
CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT 'loi-song',
  is_pillar INTEGER NOT NULL DEFAULT 0,
  content_html TEXT NOT NULL,
  cover_url TEXT,
  health_sensitive INTEGER NOT NULL DEFAULT 0,   -- 1 = bài về vấn đề sức khoẻ: không hiện khối sản phẩm
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_articles_topic ON articles(topic, status, id DESC);

-- Tìm kiếm toàn văn (FTS5), lưu bản không dấu để gõ "tao xoan" vẫn ra "tảo xoắn"
CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(title, excerpt, body, tokenize = 'unicode61 remove_diacritics 2');
CREATE TRIGGER IF NOT EXISTS articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(rowid, title, excerpt, body) VALUES (new.id, new.title, new.excerpt, new.content_html);
END;
CREATE TRIGGER IF NOT EXISTS articles_au AFTER UPDATE ON articles BEGIN
  DELETE FROM articles_fts WHERE rowid = old.id;
  INSERT INTO articles_fts(rowid, title, excerpt, body) VALUES (new.id, new.title, new.excerpt, new.content_html);
END;
CREATE TRIGGER IF NOT EXISTS articles_ad AFTER DELETE ON articles BEGIN
  DELETE FROM articles_fts WHERE rowid = old.id;
END;

-- Video kênh Duy Vo (đồng bộ tự động + chỉnh tay)
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  youtube_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  topic TEXT NOT NULL DEFAULT 'loi-song',
  is_bo3 INTEGER NOT NULL DEFAULT 0,
  near_product_allowed INTEGER NOT NULL DEFAULT 1,
  start_seconds INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','pending','hidden')),
  pinned INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'manual',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_videos_topic ON videos(topic, status, pinned DESC, published_at DESC);

-- Thư viện tài liệu khoa học
CREATE TABLE IF NOT EXISTS refs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic TEXT NOT NULL,
  kind TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('kha-vung','trung-binh','han-che','rat-han-che','quan-diem')),
  year INTEGER NOT NULL,
  authors TEXT NOT NULL,
  title TEXT NOT NULL,
  venue TEXT NOT NULL DEFAULT '',
  summary_vi TEXT NOT NULL,
  url TEXT
);

-- Từ điển thuật ngữ (giải thích ngay trong bài)
CREATE TABLE IF NOT EXISTS glossary (
  term TEXT PRIMARY KEY,
  definition TEXT NOT NULL
);
