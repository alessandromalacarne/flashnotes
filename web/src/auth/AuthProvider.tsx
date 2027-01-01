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
// merge is reported through the sync status listener; the local notes are
// never at risk.
async function enableSyncFor(user: User): Promise<void> {
  await migrateLegacyUser(user.id).catch(() => undefined);
  setLinkedUser(user.id);
  enableSync();
  await initialSync().catch(() => undefined);
}

type SetUser = Dispatch<SetStateAction<User | null>>;

// Signing out only stops syncing; local notes stay put.
function stopSync(setUser: SetUser): void {
  setLinkedUser(null);
  disableSync();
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

function useAccountActions(setUser: SetUser) {
  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      stopSync(setUser);
    }
  }, [setUser]);

  // Wipe the local database first: if it cannot be removed, the account
  // stays alive and the caller shows the failure instead of leaving a copy
  // of a deleted account on the device.
  const deleteAccount = useCallback(async () => {
    await clearUserData(BROWSER_DATABASE_ID);
    await apiDeleteAccount();
    stopSync(setUser);
  }, [setUser]);

  return { signOut, deleteAccount };
}

function useAuthActions(setUser: SetUser) {
  return {
    ...useSignInActions(setUser),
    ...useAccountActions(setUser),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, loading } = useCurrentUser();
  const [syncFailed, setSyncFailed] = useState(false);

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
      disableSync();
      return;
    }
    void enableSyncFor(user);
  }, [user, loading]);

  const actions = useAuthActions(setUser);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      syncFailed,
      ...actions,
    }),
    [user, loading, syncFailed, actions],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
