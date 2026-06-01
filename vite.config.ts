import { defineConfig } from 'vite';

export default defineConfig({
  root: 'demo',
  publicDir: '../fixtures',
  server: {
    port: 5173,
    open: true,
  },
  build: {
    outDir: '../dist-demo',
    emptyOutDir: true,
  },
});
