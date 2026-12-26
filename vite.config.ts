import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the site works from any project path.
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  test: { include: ['tests/*.test.ts'] },
});
