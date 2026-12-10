import { defineConfig } from 'vite';
export default defineConfig({
  build: { target: 'es2020', chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
  test: { environment: 'node', include: ['tests/**/*.test.js'] }
});
