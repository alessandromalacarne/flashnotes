import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import {
  deleteAccount as apiDeleteAccount,
  getCurrentUser,
  signIn as apiSignIn,
  signOut as apiSignOut,
  signUp as apiSignUp,
  type User,
} from '../api';
import { AuthContext, type AuthState } from './auth-context';
import {
  BROWSER_DATABASE_ID,
  clearUserData,
  migrateLegacyUser,
  setLinkedUser,
} from '../local/store';
import {
  disableSync,
  enableSync,
  initialSync,
  setSyncStatusListener,
} from '../local/sync';

function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((current) => {
        if (active) {
          setUser(current);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { user, setUser, loading };
}

// Starts syncing for a signed-in user: upgrades any legacy per-account
// database file into the local one, then merges with the server. A failed
// migration is logged with its cause and surfaced through
// setMigrationFailed — never swallowed: the shell shows it, and because
// the legacy pool is wiped only after a successful merge, the next
// sign-in retries it. Syncing the main database still proceeds, so a
// broken legacy pool does not block the notes already in the local store.
async function enableSyncFor(
  user: User,
  isCurrent: () => boolean,
  setMigrationFailed: (failed: boolean) => void,
): Promise<void> {
  try {
    await migrateLegacyUser(user.id);
    if (isCurrent()) {
      setMigrationFailed(false);
    }
  } catch (cause) {
    console.error('Could not migrate the legacy local database', cause);
    if (isCurrent()) {
      setMigrationFailed(true);
    }
  }
  // Signing out (or switching accounts) while the migration was running
  // supersedes this start-up: linking now would re-enable sync for a
  // session that is already gone.
  if (!isCurrent()) {
    return;
  }
  setLinkedUser(user.id);
  enableSync();
  try {
    await initialSync(isCurrent);
  } catch (cause) {
    // Read and push failures are already reported through the sync status
    // listener; log the cause so the failure is diagnosable, then stop.
    console.error('Initial sync failed', cause);
  }
}

type SetUser = Dispatch<SetStateAction<User | null>>;

// Signing out only stops syncing; local notes stay put. Disabling sync
// first ensures an in-flight initial sync cannot report or push further
// batches once its current request settles.
function stopSync(setUser: SetUser, onSessionStopped: () => void): void {
  setLinkedUser(null);
  disableSync();
  onSessionStopped();
  setUser(null);
}

function useSignInActions(setUser: SetUser) {
  const signIn = useCallback(
    async (email: string, password: string) => {
      const signed = await apiSignIn(email, password);
      setUser(signed);
      return signed;
    },
    [setUser],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const created = await apiSignUp(email, password);
      setUser(created);
      return created;
    },
    [setUser],
  );

  return { signIn, signUp };
}

function useAccountActions(setUser: SetUser, onSessionStopped: () => void) {
  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      stopSync(setUser, onSessionStopped);
    }
  }, [setUser, onSessionStopped]);

  // Wipe the local database first: if it cannot be removed, the account
  // stays alive and the caller shows the failure instead of leaving a copy
  // of a deleted account on the device.
  const deleteAccount = useCallback(async () => {
    await clearUserData(BROWSER_DATABASE_ID);
    await apiDeleteAccount();
    stopSync(setUser, onSessionStopped);
  }, [setUser, onSessionStopped]);

  return { signOut, deleteAccount };
}

function useAuthActions(setUser: SetUser, onSessionStopped: () => void) {
  return {
    ...useSignInActions(setUser),
    ...useAccountActions(setUser, onSessionStopped),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, loading } = useCurrentUser();
  const [syncFailed, setSyncFailed] = useState(false);
  const [migrationFailed, setMigrationFailed] = useState(false);
  // Bumped whenever the session changes or ends, so a stale enableSyncFor
  // continuation can tell it has been superseded and must not link, enable
  // sync, or start the initial sync for the old session.
  const syncGeneration = useRef(0);
  const invalidateSync = useCallback(() => {
    syncGeneration.current += 1;
    setSyncFailed(false);
    setMigrationFailed(false);
  }, []);

  useEffect(() => {
    setSyncStatusListener(setSyncFailed);
    return () => setSyncStatusListener(null);
  }, []);

  // One person per browser profile: a restored or fresh session syncs to
  // its account, and signing in as a different account simply re-links the
  // same local notes to it.
  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      // No setState here: stopSync already cleared the failure flag when
      // the session ended from the UI; a restored anonymous session starts
      // with it cleared.
      syncGeneration.current += 1;
      disableSync();
      return;
    }
    const generation = syncGeneration.current + 1;
    syncGeneration.current = generation;
    void enableSyncFor(
      user,
      () => syncGeneration.current === generation,
      setMigrationFailed,
    );
    return () => {
      syncGeneration.current += 1;
      disableSync();
    };
  }, [user, loading, invalidateSync]);

  const actions = useAuthActions(setUser, invalidateSync);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      syncFailed,
      migrationFailed,
      ...actions,
    }),
    [user, loading, syncFailed, migrationFailed, actions],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
