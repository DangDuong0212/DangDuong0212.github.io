import { defineConfig, transformWithEsbuild } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'jsx-in-js',
      enforce: 'pre',
      async transform(code, id) {
        if (id.endsWith('.js') && !id.includes('/node_modules/')) {
          return transformWithEsbuild(code, id, { loader: 'jsx', jsx: 'automatic' });
        }
      },
    },
  ],
  optimizeDeps: { esbuildOptions: { loader: { '.js': 'jsx' } } },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ['.webcontainer.io', '.webcontainer-api.io', '.stackblitz.io'],
    proxy: {
      '/api': 'http://localhost:8081',
      '/images': 'http://localhost:8081',
      '/videos': 'http://localhost:8081',
    },
  },
});
