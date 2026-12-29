import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        config: resolve(__dirname, 'config.html'),
        sorteio: resolve(__dirname, 'sorteio.html')
      }
    }
  },
  server: {
    port: 5173
  },
  preview: {
    port: 4173
  }
});
