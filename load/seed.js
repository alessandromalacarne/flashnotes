import { emailFor, guardRemote, intEnv, signUp, statusIs } from './lib/client.js';

// Creates SEED_COUNT users for RUN_ID, one sign-up per iteration, sequentially.
// 201 = created, 409 = already exists (re-running seed for a RUN_ID is safe).
// Run it against the target BEFORE any measured scenario, with that target's
// AUTH_THROTTLE_LIMIT raised (local/clone only) — prod allows 5/min/IP.
guardRemote('seed');

export const options = {
  vus: 1,
  iterations: intEnv('SEED_COUNT', 20),
  thresholds: {
    checks: ['rate>0.99'],
  },
};

export default function () {
  const index = __ITER + 1;
  const res = signUp(index);
  if (res.status === 429) {
    console.error(
      `sign-up throttled (429) at ${emailFor(index)}: raise AUTH_THROTTLE_LIMIT on the target (local/clone only).`,
    );
  }
  statusIs(res, [201, 409], `seed ${emailFor(index)}`);
}
