import { workerDatabaseUrl } from './e2e-db.js';

// Runs in every fork worker before the spec files import the app module, so
// each worker's PrismaService connects to its own database (see e2e-db.ts).
process.env.DATABASE_URL = workerDatabaseUrl(process.env.VITEST_POOL_ID ?? '1');
