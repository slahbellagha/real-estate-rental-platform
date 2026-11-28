import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const frontendDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  // Read .env files next to this config, whatever directory Vite is started from.
  const env = loadEnv(mode, frontendDir, '');

  // In development the browser calls /api on the Vite server, which forwards to the backend.
  const apiProxy = {
    '/api': {
      target: env.API_PROXY_TARGET || 'http://localhost:5000',
      changeOrigin: true,
    },
  };

  return {
    plugins: [react()],
    server: { port: 5173, proxy: apiProxy },
    preview: { port: 4173, proxy: apiProxy },
  };
});
