# Bộ 3 dinh dưỡng xanh (bo3dinhduong.duyvo.win)

Chuyên trang kiến thức về tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens. Biên soạn và cá nhân hoá bởi Duy Vo.
Cloudflare Workers + D1 + KV + R2 + Analytics Engine, React 19 + Tailwind 4, kiến trúc modular monolith.

## Chạy trên máy
```bash
npm ci
cp .dev.vars.example .dev.vars            # đặt ADMIN_TOKEN dài ≥ 32 ký tự
npm run db:migrate:local                  # tạo bảng + dữ liệu mẫu (4 bài trụ cột, 35 tài liệu, 18 thuật ngữ, 13 video)
npm run dev                               # http://localhost:5173
npm run typecheck && npm test             # kiểm tra trước khi đẩy code
```

## Triển khai
AI Studio → GitHub (`main`) → Cloudflare Workers Builds. Build command `npm run build:cf`, deploy command `npm run deploy:cf`. Từng bước: `docs/AISTUDIO_BUILD_GUIDE.md`; kiến trúc: `docs/ARCHITECTURE.md`.
