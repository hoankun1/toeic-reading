// Chép kết quả build (dist/) vào TOEIC.Web.Host/wwwroot để Web.Host phục vụ website ở "/".
// Chỉ thay index.html, favicon.png và thư mục assets/; giữ nguyên các tệp khác (ví dụ swagger/).
// Bỏ qua bước chép: đặt biến môi trường SKIP_WWWROOT=1.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.env.SKIP_WWWROOT === '1') {
  console.log('[copy-to-wwwroot] Bỏ qua (SKIP_WWWROOT=1).')
  process.exit(0)
}

const here = path.dirname(fileURLToPath(import.meta.url))
const dist = path.resolve(here, '../dist')
const wwwroot = path.resolve(here, '../../aspnet-core/src/TOEIC.Web.Host/wwwroot')

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('[copy-to-wwwroot] Không thấy dist/index.html – hãy chạy vite build trước.')
  process.exit(1)
}
if (!fs.existsSync(wwwroot)) {
  console.error(`[copy-to-wwwroot] Không thấy thư mục ${wwwroot}`)
  process.exit(1)
}

for (const name of ['index.html', 'favicon.png', 'assets']) {
  fs.rmSync(path.join(wwwroot, name), { recursive: true, force: true })
}
fs.cpSync(dist, wwwroot, { recursive: true })
console.log(`[copy-to-wwwroot] Đã chép dist/ → ${wwwroot}`)
