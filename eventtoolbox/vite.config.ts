import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Premium tool modules are emitted under assets/premium/ so the Pages Function
// middleware (functions/_middleware.ts) can refuse to serve them without a
// server-validated licence session.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) =>
          chunk.facadeModuleId && chunk.facadeModuleId.includes('/src/tools/premium/')
            ? 'assets/premium/[name]-[hash].js'
            : 'assets/[name]-[hash].js',
      },
    },
  },
});
