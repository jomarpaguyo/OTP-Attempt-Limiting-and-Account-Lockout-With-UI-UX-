import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: '/static/dashboard/',
  build: { outDir: '../src/web/static/dashboard', emptyOutDir: true },
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  plugins: [tailwind()],
})
