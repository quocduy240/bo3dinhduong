import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { fileURLToPath } from "node:url";
import { env } from "node:process";

export default defineConfig({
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
});
