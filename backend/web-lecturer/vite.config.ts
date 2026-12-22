import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// Dev: `npm run dev` chạy cổng 3000 và chuyển tiếp /api tới Web.Host (VITE_PROXY_TARGET, mặc định https://localhost:44311).
// Build: `npm run build` tạo dist/ rồi scripts/copy-to-wwwroot.mjs chép vào TOEIC.Web.Host/wwwroot.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_PROXY_TARGET || 'https://localhost:44311'
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 3000,
      strictPort: true,
      proxy: { '/api': { target, changeOrigin: true, secure: false } },
    },
    preview: { port: 3000, strictPort: true },
    build: { outDir: 'dist', emptyOutDir: true, sourcemap: false },
  }
})
