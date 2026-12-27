import { defineConfig } from "vite";

export default defineConfig({
  // 既定ではリポジトリ中のHTMLを調べるので、out/ の一覧ページなどを除く
  optimizeDeps: { entries: ["index.html"] },
  server: { watch: { ignored: ["**/out/**", "**/images/**", "**/reference/**", "**/.direnv/**"] } },
});
