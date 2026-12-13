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
});
