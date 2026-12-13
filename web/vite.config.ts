import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

// Stryker runs the suite from a sandbox outside the project root, where Vite's
// fs allow list blocks the sqlite wasm asset imported with `?url`. Relax the
// check for tests only; the dev server keeps its strict allow list.
const testing = process.env.VITEST !== undefined;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The shared core is a `file:` dependency, so Vite resolves it to a real
    // path outside web/. Allow the repository root in dev; the build and the
    // test run read it from node_modules without this list.
    fs: { strict: !testing, allow: ['.', '..'] },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    env: { NODE_ENV: 'test' },
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Playwright (e2e/) is a separate runner — keep vitest off it.
    exclude: [...configDefaults.exclude, '.stryker-tmp/**', 'e2e/**'],
  },
});
