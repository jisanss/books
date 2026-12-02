import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// GitHub Pages 처럼 하위 경로(/books/)에 배포할 때는 VITE_BASE_PATH=/books/ 로 빌드한다.
// 값이 없으면 루트(/)로 빌드되므로 Netlify(jisansbn.netlify.app) 배포는 그대로 동작한다.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
})
