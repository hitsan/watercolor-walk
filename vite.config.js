import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pagesでは /watercolor-walk/ の下に置かれるので、素材を相対パスで読む
  base: "./",
  // 既定ではリポジトリ中のHTMLを調べるので、out/ の一覧ページなどを除く
  optimizeDeps: { entries: ["index.html"] },
  server: { watch: { ignored: ["**/out/**", "**/images/**", "**/reference/**", "**/.direnv/**"] } },
});
