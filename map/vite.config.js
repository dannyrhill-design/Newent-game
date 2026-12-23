import { defineConfig } from 'vite';
// Relative paths, so the built folder works at any address or sub-folder.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
