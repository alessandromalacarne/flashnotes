import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// nixpkgs `playwright-test` ships browsers under
// /nix/store/<hash>-playwright-browsers but only exports
// PLAYWRIGHT_BROWSERS_PATH when invoked through its own wrapper. The
// npm-side runner bypasses the wrapper, so point at the store dir here.
// Non-Nix hosts (CI) keep the default cache path.
function nixBrowsersPath(): string | undefined {
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) {
    return process.env.PLAYWRIGHT_BROWSERS_PATH;
  }
  const store = '/nix/store';
  const candidates = readdirSync(store, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.endsWith('-playwright-browsers'))
    .map((e) => join(store, e.name));
  // Pick the store dir with the highest chromium build (matches the
  // installed @playwright/test revision); lex order misranks hashes.
  const key = (dir: string): number => {
    const builds = readdirSync(dir)
      .map((name) => /^chromium-(\d+)$/.exec(name)?.[1] ?? '0')
      .map(Number);
    return Math.max(0, ...builds);
  };
  return candidates.sort((a, b) => key(b) - key(a))[0];
}
const browsersPath = nixBrowsersPath();
if (browsersPath) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = browsersPath;
}

// Two-tab SharedWorker pass. Needs the production build because Vite dev
// (HMR) can leave a stale worker holding the OPFS handles — `vite preview`
// serves the built bundle, which is what ships.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
  },
  webServer: {
    // Anonymous workspace: getCurrentUser() tolerates a missing API
    // (fetch failure -> setLocalUser(null)), so no Postgres is needed.
    command:
      'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
