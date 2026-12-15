import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ['.webcontainer.io', '.webcontainer-api.io', '.stackblitz.io'],
    proxy: { '/api': 'http://localhost:8081', '/images': 'http://localhost:8081' }
  }
});
