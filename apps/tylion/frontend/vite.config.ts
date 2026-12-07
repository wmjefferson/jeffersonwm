import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('../', import.meta.url)), '');
  return {
    plugins: [react()],
    envDir: '..',
    base: env.TYLION_BASE_PATH || '/',
    define: { __TYLION_VERSION__: JSON.stringify(version) },
    server: { host: '127.0.0.1', port: 5180, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8170' } },
    build: { outDir: 'dist', emptyOutDir: true },
  };
});
