import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  // Keep the build portable under /idea-vortex/v2/ and preserve /ar/.
  base: './',
  server: {
    // The source reuses the existing logo and mobile loop in idea-vortex/.
    fs: { allow: [fileURLToPath(new URL('../', import.meta.url))] },
  },
  build: {
    rollupOptions: {
      input: {
        en: fileURLToPath(new URL('./index.html', import.meta.url)),
        ar: fileURLToPath(new URL('./ar/index.html', import.meta.url)),
      },
    },
  },
});
