import { check } from 'k6';
import { sleep } from 'k6';
import {
  intEnv,
  makeNote,
  me,
  RUN_ID,
  signIn,
  statusIs,
  syncPush,
  syncRead,
  uuidFromKey,
} from './lib/client.js';

// 1 VU proving the whole flow works against this target (seeded user 1):
// sign-in -> read sync state -> push a note -> check session. Always run
// smoke first; a failure here is a harness/target bug, not capacity data.
const P95_MS = intEnv('P95_MS', 2000);

export const options = {
  vus: 1,
  iterations: intEnv('ITERATIONS', 3),
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    http_req_duration: [`p(95)<${P95_MS}`],
  },
};

export default function () {
  if (!statusIs(signIn(1), [200], 'smoke sign-in')) {
    return;
  }

  statusIs(syncRead(), [200], 'smoke sync-read');

  const note = makeNote(
    uuidFromKey(`${RUN_ID}:smoke:${__ITER}`),
    `loadtest smoke ${RUN_ID} iteration ${__ITER}`,
  );
  statusIs(syncPush([note]), [200], 'smoke sync-push');

  const meRes = me();
  check(meRes, {
    'smoke me returns the user': (r) =>
      r.status === 200 && (r.json('user') || {}).email === `loadtest-${RUN_ID}-1@example.com`,
  });

  sleep(0.2);
}
