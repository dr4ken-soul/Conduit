import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

// Forge serves this build as Custom UI static resources. Relative asset
// URLs (base './') keep the panel working under Forge resource paths.
export default defineConfig({
  root: rootDir,
  plugins: [react()],
  base: './',
  build: {
    outDir: 'build',
    emptyOutDir: true,
  },
});
