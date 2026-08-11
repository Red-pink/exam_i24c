import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement, le proxy évite toute configuration CORS :
// le frontend appelle /api/... qui est redirigé vers le backend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
