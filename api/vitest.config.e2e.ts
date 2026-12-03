import { configDefaults, defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';
import { E2E_MAX_WORKERS } from './test/e2e-db.js';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    exclude: [...configDefaults.exclude, '.stryker-tmp/**'],
    globalSetup: ['./test/global-setup.e2e.ts'],
    // Each worker pins DATABASE_URL to its own database (test/worker-env.e2e.ts).
    setupFiles: ['./test/worker-env.e2e.ts'],
    maxWorkers: E2E_MAX_WORKERS,
    // Real password hashing plus Postgres and coverage instrumentation push a
    // single test past Vitest's 5s default on a loaded machine.
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
    },
  },
});
