import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isDev = mode === 'development';
  const apiTarget = env.VITE_REBELLION_API_PROXY || 'http://localhost:8180';

  return {
    base: isDev ? '/' : '/rebellion/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 8185,
      host: '0.0.0.0',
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
      allowedHosts: [
        'api-rebellion.jeffersonwm.com',
        'jeffersonwm.com',
        'www.jeffersonwm.com',
        'localhost',
        '127.0.0.1',
      ],
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
