import { afterEach, describe, expect, it, vi } from 'vitest';
import { E2E_MAX_WORKERS } from './e2e-db.js';

const originalUrl = process.env.TEST_DATABASE_URL;

function resetUrl(): void {
  if (originalUrl === undefined) delete process.env.TEST_DATABASE_URL;
  else process.env.TEST_DATABASE_URL = originalUrl;
}

describe('workerDatabaseNames', () => {
  afterEach(resetUrl);

  it("lists exactly this run's per-worker databases, nothing else", async () => {
    delete process.env.TEST_DATABASE_URL;
    vi.resetModules();
    const { workerDatabaseNames } = await import('./e2e-db.js');
    const names = workerDatabaseNames();
    expect(names).toHaveLength(E2E_MAX_WORKERS);
    expect(names).toContain('flashnotes_test_1');
    expect(names).toContain(`flashnotes_test_${E2E_MAX_WORKERS}`);
    // Stale databases from runs with other worker counts are never listed —
    // teardown only drops the databases this run owns.
    expect(names).not.toContain('flashnotes_test_99');
    expect(names).not.toContain('flashnotes_test');
    expect(names).not.toContain('flashnotes_test_dev');
  });

  it('derives the names from TEST_DATABASE_URL', async () => {
    process.env.TEST_DATABASE_URL =
      'postgresql://postgres:postgres@localhost:5432/custom_base';
    vi.resetModules();
    const { workerDatabaseNames } = await import('./e2e-db.js');
    expect(workerDatabaseNames()).toContain('custom_base_1');
  });
});
