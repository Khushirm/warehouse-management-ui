import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// API base URL resolution (first match wins):
//   VITE_API_BASE_URL -> API_BASE_URL -> REACT_APP_API_BASE_URL -> http://127.0.0.1:8000
// Real environment variables take precedence over values from .env files.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const apiBaseUrl = (
    env.VITE_API_BASE_URL ||
    env.API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    'http://127.0.0.1:8000'
  ).replace(/\/+$/, '');
  const host = env.HOST || '127.0.0.1';
  const port = Number(env.PORT) || 5173;

  return {
    plugins: [react()],
    define: {
      __API_BASE_URL__: JSON.stringify(apiBaseUrl),
    },
    server: { host, port, strictPort: true },
    preview: { host, port, strictPort: true },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router'],
            mui: ['@mui/material', '@emotion/react', '@emotion/styled'],
            charts: ['@mui/x-charts'],
          },
        },
      },
    },
  };
});
