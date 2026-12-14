#!/usr/bin/env node
/**
 * Đồng bộ 5 ảnh minh hoạ WebP gọn nhẹ của trang "Thư viện tài liệu khoa học" trực tiếp lên R2 bucket bo3-r2.
 * Cách chạy: node scripts/upload-library-r2.mjs [--local]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const isLocal = process.argv.includes("--local");
const bucket = "bo3-r2";
const files = ["hero.webp", "tao.webp", "co.webp", "greens.webp", "loi-song.webp"];

for (const name of files) {
  const localPath = path.resolve("public/img/library", name);
  if (!fs.existsSync(localPath)) {
    throw new Error(`Thiếu tệp ảnh minh hoạ: ${localPath}`);
  }
  const key = `img/library/${name}`;
  const args = [
    "wrangler",
    "r2",
    "object",
    "put",
    `${bucket}/${key}`,
    "--file",
    localPath,
    "--content-type",
    "image/webp",
    "--cache-control",
    "public, max-age=31536000, immutable",
    isLocal ? "--local" : "--remote",
  ];
  console.log(`Đang tải ${key} (${(fs.statSync(localPath).size / 1024).toFixed(1)} KB) lên R2 ${bucket}...`);
  execFileSync("npx", args, { stdio: "inherit" });
}
console.log("Hoàn tất đồng bộ 5 ảnh minh hoạ Thư viện lên R2.");
