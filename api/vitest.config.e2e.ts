import { configDefaults, defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    exclude: [...configDefaults.exclude, '.stryker-tmp/**'],
    globalSetup: ['./test/global-setup.e2e.ts'],
    fileParallelism: false,
    // Real password hashing plus Postgres and coverage instrumentation push a
    // single test past Vitest's 5s default on a loaded machine.
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgresql://postgres:postgres@localhost:5432/flashnotes_test',
    },
  },
});
