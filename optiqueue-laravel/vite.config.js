import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    laravel({
      input: 'resources/js/app.tsx',
      refresh: true,
    }),
    react(),
  ],
  server: {
    host: '0.0.0.0',     // listen on all interfaces (works with Sail)
    port: 5173,
    strictPort: true,
    hmr: {
      host: '127.0.0.1', // browser connects via IPv4 (avoids ::1 issues)
      port: 5173,
    },
  },
});
