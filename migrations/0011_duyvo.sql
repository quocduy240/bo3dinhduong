-- migrations/0011_duyvo.sql
-- Cài đặt "Duy Vo" (dấu ấn ảnh, tài trợ, giao lưu) sửa được trong /admin, và nhật ký yêu cầu giao lưu.
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES ('duyvo', json('{
  "watermark": { "enabled": true, "text": "Duy Vo", "burnInUploads": true },
  "sponsor": {
    "enabled": true,
    "bankName": "Vietcombank",
    "bankBin": "970436",
    "accountName": "VÕ QUỐC DUY",
    "accountNumber": "0071000629172",
    "transferNote": "Tai tro Duy Vo",
    "paypalEmail": "quocduy240@gmail.com",
    "message": "Mỗi khoản tài trợ giúp Duy Vo có thêm thời gian cho trải nghiệm thực tế, nghiên cứu tài liệu và thể nghiệm, để mang đến và chia sẻ kiến thức chăm sóc sức khoẻ chủ động có giá trị cho cộng đồng người Việt khắp cả nước và trên thế giới."
  },
  "contact": {
    "enabled": true,
    "zalo": "0946778933",
    "email": "duyvothucduong@gmail.com",
    "intro": "Duy Vo sẵn lòng giao lưu, chia sẻ kinh nghiệm chăm sóc sức khoẻ chủ động qua ăn uống và lối sống. Đây là chia sẻ từ trải nghiệm cá nhân, không thay cho chẩn đoán hay điều trị của bác sĩ."
  },
  "updatedAt": "2026-12-14T00:00:00.000Z"
}'), CURRENT_TIMESTAMP);
