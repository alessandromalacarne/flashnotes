import {
  useCallback,
  useEffect,
  useMemo,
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
import { BROWSER_DATABASE_ID, clearUserData } from '../local/store';
import {
  createSyncSession,
  endSyncSession,
  setSyncStatusListener,
  startSync,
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

type SetUser = Dispatch<SetStateAction<User | null>>;

// Signing out only stops syncing; local notes stay put. Ending the session
// first ensures an in-flight initial sync cannot report or push further
// batches once its current request settles.
function stopSync(setUser: SetUser, clearSyncFailures: () => void): void {
  endSyncSession(null);
  clearSyncFailures();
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

function useAccountActions(setUser: SetUser, clearSyncFailures: () => void) {
  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      stopSync(setUser, clearSyncFailures);
    }
  }, [setUser, clearSyncFailures]);

  // Wipe the local database first: if it cannot be removed, the account
  // stays alive and the caller shows the failure instead of leaving a copy
  // of a deleted account on the device.
  const deleteAccount = useCallback(async () => {
    await clearUserData(BROWSER_DATABASE_ID);
    await apiDeleteAccount();
    stopSync(setUser, clearSyncFailures);
  }, [setUser, clearSyncFailures]);

  return { signOut, deleteAccount };
}

function useAuthActions(setUser: SetUser, clearSyncFailures: () => void) {
  return {
    ...useSignInActions(setUser),
    ...useAccountActions(setUser, clearSyncFailures),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, loading } = useCurrentUser();
  const [syncFailed, setSyncFailed] = useState(false);
  const [migrationFailed, setMigrationFailed] = useState(false);
  const clearSyncFailures = useCallback(() => {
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
      // No setState here: stopSync already cleared the failure flags when
      // the session ended from the UI; a restored anonymous session starts
      // with them cleared.
      endSyncSession(null);
      return;
    }
    const session = createSyncSession(user.id);
    void startSync(session, { onMigrationFailed: setMigrationFailed });
    return () => endSyncSession(session);
  }, [user, loading]);

  const actions = useAuthActions(setUser, clearSyncFailures);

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
