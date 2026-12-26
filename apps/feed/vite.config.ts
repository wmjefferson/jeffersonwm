import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/feed/',
    plugins: [react(), tailwindcss()],
    // Widget imports the same ticket badge rules as Feed.
    build: {
      rollupOptions: {
        input: { index: 'index.html', attribution: 'src/attribution.ts' },
        preserveEntrySignatures: 'strict',
        output: {
          entryFileNames: chunk => chunk.name === 'attribution'
            ? 'assets/attribution.js' : 'assets/[name]-[hash].js',
        },
      },
    },
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
