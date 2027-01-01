import { sleep } from 'k6';
import { floatEnv, intEnv, signIn, statusIs } from './lib/client.js';

// Isolates the login rate. Sign-in runs one scrypt verification per request —
// deliberately CPU-expensive — so on a ⅛-core box this saturates before sync
// does. Every iteration signs in fresh (rotating through the seeded pool);
// the VU cookie jar simply replaces the previous session cookie.
//
// Meaningful only where AUTH_THROTTLE_LIMIT is raised (local/clone): against
// prod defaults (5/min/IP) every result here is the throttle, not capacity.
const MAX_VUS = intEnv('MAX_VUS', 5);
const POOL = intEnv('SEED_COUNT', 20);
const P95_MS = intEnv('P95_MS', 2000);
const THINK_MIN = floatEnv('THINK_MIN_S', 0.5);
const THINK_MAX = floatEnv('THINK_MAX_S', 2);

export const options = {
  scenarios: {
    auth: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: MAX_VUS },
        { duration: '2m', target: MAX_VUS },
        { duration: '30s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{endpoint:sign-in}': [`p(95)<${P95_MS}`],
  },
};

export default function () {
  const index = ((__VU * 7919 + __ITER) % POOL) + 1;
  statusIs(signIn(index), [200], 'auth sign-in');
  sleep(THINK_MIN + Math.random() * Math.max(0, THINK_MAX - THINK_MIN));
}
