import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // 让打包后的资源在 file:// 环境下使用相对路径，适配 Electron
})
