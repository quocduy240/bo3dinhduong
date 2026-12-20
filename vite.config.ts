import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { env, platform } from "node:process";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

/** Tự động áp dụng migration cho D1 cục bộ khi môi trường dev/preview khởi động sạch (chưa có bảng). */
function ensureLocalD1Migrations() {
  try {
    const migrationsDir = resolve(rootDir, "migrations");
    if (!existsSync(migrationsDir)) return;
    const stamp = readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .join("\n");
    if (!stamp) return;

    const d1Dir = resolve(rootDir, ".wrangler/state/v3/d1");
    const dbObjDir = resolve(d1Dir, "miniflare-D1DatabaseObject");
    const stampFile = resolve(d1Dir, ".migrated-stamp");
    if (existsSync(dbObjDir) && existsSync(stampFile) && readFileSync(stampFile, "utf8") === stamp) {
      return;
    }

    const bin = resolve(rootDir, "node_modules/.bin", platform === "win32" ? "wrangler.cmd" : "wrangler");
    if (!existsSync(bin)) return;
    execFileSync(bin, ["d1", "migrations", "apply", "bo3-db", "--local"], {
      cwd: rootDir,
      env: { ...env, CI: "true" },
      stdio: "pipe",
    });
    mkdirSync(d1Dir, { recursive: true });
    writeFileSync(stampFile, stamp, "utf8");
  } catch (err) {
    console.warn("[bo3] Không thể tự chạy D1 migration cục bộ:", err instanceof Error ? err.message : String(err));
  }
}

export default defineConfig(({ command }) => {
  if (command === "serve" && !env.CLOUDFLARE_API_TOKEN && !env.VITEST) {
    ensureLocalD1Migrations();
  }
  return {
    plugins: [react(), tailwindcss(), cloudflare({ remoteBindings: Boolean(env.CLOUDFLARE_API_TOKEN) })],
    resolve: { alias: { "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)) } },
    build: { target: "es2022", cssCodeSplit: true, sourcemap: true },
  environments: {
    client: {
      build: {
        // Không công khai source map của giao diện; tách thư viện ra file riêng để trình duyệt cache lâu
        sourcemap: false,
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
              if (id.includes("node_modules/react-router")) return "router";
              if (/node_modules\/(@tiptap|prosemirror-|orderedmap|rope-sequence|w3c-keyname|linkifyjs)\//.test(id)) {
                return "admin-editor";
              }
            },
          },
        },
      },
    },
    },
  };
});
