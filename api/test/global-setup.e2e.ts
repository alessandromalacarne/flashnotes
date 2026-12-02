import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import {
  E2E_MAX_WORKERS,
  adminDatabaseUrl,
  workerDatabaseName,
  workerDatabaseNames,
  workerDatabaseUrl,
} from './e2e-db.js';

const apiRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const prismaCli = createRequire(import.meta.url).resolve(
  'prisma/build/index.js',
);

export default async function setup(): Promise<() => Promise<void>> {
  const client = new Client({ connectionString: adminDatabaseUrl() });
  await client.connect();
  try {
    for (let worker = 1; worker <= E2E_MAX_WORKERS; worker++) {
      const name = workerDatabaseName(worker);
      const exists = await client.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [name],
      );
      if (exists.rowCount === 0) {
        await client.query(`CREATE DATABASE "${name}"`);
      }
    }
  } finally {
    await client.end();
  }

  for (let worker = 1; worker <= E2E_MAX_WORKERS; worker++) {
    execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
      cwd: apiRoot,
      env: { ...process.env, DATABASE_URL: workerDatabaseUrl(worker) },
      stdio: 'inherit',
    });
  }

  return teardown;
}

// Drops exactly the databases this run provisioned. `WITH (FORCE)`
// terminates any connections the fork workers left behind. Stale databases
// from runs with a different worker count are left alone; `pg.sh reset`
// removes those.
async function teardown(): Promise<void> {
  const client = new Client({ connectionString: adminDatabaseUrl() });
  await client.connect();
  try {
    for (const name of workerDatabaseNames()) {
      await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    }
  } finally {
    await client.end();
  }
}
