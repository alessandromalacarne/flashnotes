import { sleep } from 'k6';
import {
  floatEnv,
  intEnv,
  makeNote,
  RUN_ID,
  sessionCookie,
  signIn,
  statusIs,
  syncPush,
  syncRead,
  uuidFromKey,
} from './lib/client.js';

// The capacity probe. Each VU owns one seeded user (VU n -> user n, pool
// wraps), signs in once, then loops: read sync state, push a small batch,
// think. Pushes update a bounded pool of NOTES_PER_USER note ids in place,
// so per-user state (and GET /sync payload size) does not grow during the run.
//
// Ramp: 25% of MAX_VUS (1m) -> MAX_VUS (2m) -> hold MAX_VUS (3m) -> down.
// Start low on the VM (e.g. MAX_VUS=10) and double between runs; the knee is
// where p95 latency climbs while throughput stops rising, or errors appear.
const MAX_VUS = intEnv('MAX_VUS', 20);
const POOL = intEnv('SEED_COUNT', MAX_VUS);
const NOTES_PER_USER = 50;
const THINK_MIN = floatEnv('THINK_MIN_S', 2);
const THINK_MAX = floatEnv('THINK_MAX_S', 5);
const P95_MS = intEnv('P95_MS', 2000);

export const options = {
  scenarios: {
    baseline: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: Math.max(1, Math.round(MAX_VUS * 0.25)) },
        { duration: '2m', target: MAX_VUS },
        { duration: '3m', target: MAX_VUS },
        { duration: '30s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{endpoint:sync-read}': [`p(95)<${P95_MS}`],
    'http_req_duration{endpoint:sync-push}': [`p(95)<${P95_MS}`],
    'http_req_duration{endpoint:sign-in}': [`p(95)<${P95_MS}`],
  },
};

const userIndex = ((__VU - 1) % POOL) + 1;
let session = null;

function think() {
  sleep(THINK_MIN + Math.random() * Math.max(0, THINK_MAX - THINK_MIN));
}

function pushBatch() {
  // Mostly small edits like the real client; ~5% of pushes are a 25-note batch.
  const size = Math.random() < 0.05 ? 25 : 1 + Math.floor(Math.random() * 4);
  const startSlot = Math.floor(Math.random() * (NOTES_PER_USER - size + 1));
  const epoch = '2026-01-01T00:00:00.000Z';
  const notes = [];
  for (let s = 0; s < size; s++) {
    const slot = startSlot + s;
    notes.push(
      makeNote(
        uuidFromKey(`${RUN_ID}:${userIndex}:note:${slot}`),
        `loadtest ${RUN_ID} user ${userIndex} iter ${__ITER} at ${Date.now()}`,
        epoch,
      ),
    );
  }
  return syncPush(notes, session);
}

export default function () {
  if (!session) {
    const signInRes = signIn(userIndex);
    if (!statusIs(signInRes, [200], 'baseline sign-in')) {
      sleep(1);
      return;
    }
    session = sessionCookie(signInRes);
  }

  const readRes = syncRead(session);
  statusIs(readRes, [200], 'baseline sync-read');
  if (readRes.status === 401) {
    session = null;
    return;
  }
  think();

  const pushRes = pushBatch();
  statusIs(pushRes, [200], 'baseline sync-push');
  if (pushRes.status === 401) {
    session = null;
  }
  think();
}
