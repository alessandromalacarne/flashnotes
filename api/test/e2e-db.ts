import { availableParallelism } from 'node:os';

// Base URL for the e2e databases. Each fork worker gets its own database
// (`<base>_<poolId>`) so spec files can run in parallel without truncating
// each other's data — see worker-env.e2e.ts and global-setup.e2e.ts.
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/flashnotes_test';

// vitest's maxWorkers is pinned to the same value so no worker ever lands on
// a database that global setup did not provision.
export const E2E_MAX_WORKERS = Math.max(
  1,
  Math.floor(availableParallelism() / 2),
);

export function workerDatabaseName(workerId: string | number): string {
  const base = new URL(TEST_DATABASE_URL).pathname.replace(/^\/+|\/+$/g, '');
  return `${base}_${workerId}`;
}

export function workerDatabaseUrl(workerId: string | number): string {
  const url = new URL(TEST_DATABASE_URL);
  url.pathname = `/${workerDatabaseName(workerId)}`;
  return url.toString();
}

export function adminDatabaseUrl(): string {
  const url = new URL(TEST_DATABASE_URL);
  url.pathname = '/postgres';
  return url.toString();
}

// The databases this run owns: teardown drops exactly these, never the base
// database or stale leftovers from runs with a different worker count.
export function workerDatabaseNames(): string[] {
  return Array.from({ length: E2E_MAX_WORKERS }, (_, i) =>
    workerDatabaseName(i + 1),
  );
}
