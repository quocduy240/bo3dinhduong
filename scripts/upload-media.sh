#!/usr/bin/env bash
# Tải ảnh sản phẩm thật trong public/img lên R2 (bucket bo3-r2) dưới khoá img/<tên file>
set -euo pipefail
BUCKET="${1:-bo3-r2}"
for f in public/img/*; do
  npx wrangler r2 object put "$BUCKET/img/$(basename "$f")" --file "$f" --remote
done
