import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  base: process.env.VITE_ADMIN_BASE || '/',
  build: {
    outDir: 'dist-admin',
    rollupOptions: {
      input: path.resolve(process.cwd(), 'admin-index.html'),
    },
  },
  plugins: [
    react(),
    {
      name: 'serve-admin-html',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const url = req.url || '';
          const upgrade = req.headers.upgrade || '';
          if (
            upgrade.toLowerCase() === 'websocket' ||
            url.startsWith('/@') ||
            url.startsWith('/node_modules') ||
            url.startsWith('/src') ||
            url.startsWith('/api') ||
            url.includes('.')
          ) {
            return next();
          }
          req.url = '/admin-index.html';
          next();
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), './src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-is',
      'antd',
      '@ant-design/icons',
      '@rc-component/trigger',
      '@xyflow/react',
    ],
  },
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        timeout: 180000,
      },
    },
  },
});
