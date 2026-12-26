import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isDev = mode === 'development'
  const apiTarget = env.VITE_SCALLIONS_API_PROXY || 'http://JEFFERSHIZZLE-D:8160'

  return {
    base: isDev ? '/' : '/scallions/',
    plugins: [react()],
    server: {
      port: 5178,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/health': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
