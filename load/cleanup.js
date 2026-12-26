import {
  deleteAccount,
  emailFor,
  guardRemote,
  intEnv,
  sessionCookie,
  signIn,
  statusIs,
} from './lib/client.js';

// Deletes every SEED_COUNT user created for RUN_ID. A 401 on sign-in means
// the account is already gone, so cleanup is safe to re-run.
guardRemote('cleanup');

export const options = {
  vus: 1,
  iterations: intEnv('SEED_COUNT', 20),
  thresholds: {
    checks: ['rate>0.99'],
  },
};

export default function () {
  const index = __ITER + 1;
  const signInRes = signIn(index);
  if (signInRes.status === 401) {
    statusIs(signInRes, [401], `cleanup ${emailFor(index)} already gone`);
    return;
  }
  if (!statusIs(signInRes, [200], `cleanup sign-in ${emailFor(index)}`)) {
    return;
  }
  statusIs(deleteAccount(sessionCookie(signInRes)), [204], `cleanup delete ${emailFor(index)}`);
}
