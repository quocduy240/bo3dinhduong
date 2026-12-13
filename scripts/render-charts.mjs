// Chạy script vẽ biểu đồ của bản xem trước trong một DOM giả, trả về HTML tĩnh theo id (dùng khi sinh dữ liệu D1)
import { readFileSync } from "node:fs";
const html = readFileSync(process.argv[2], "utf8");
const out = {};
const el = (id) => ({ set innerHTML(v) { out[id] = v; }, get innerHTML() { return out[id] ?? ""; } });
globalThis.document = { getElementById: el };
for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(code)();
console.log(JSON.stringify(out));
