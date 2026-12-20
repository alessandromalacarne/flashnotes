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
import { clearUserData, setLocalUser } from '../local/store';
import { disableSync, enableSync, initialSync } from '../local/sync';

function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((current) => {
        if (active) {
          setUser(current);
          setLocalUser(current?.id ?? null);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setLocalUser(null);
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

// The session actions behind AuthState: each one calls the API, then keeps
// the local store's current user and the context user in step.
function useAuthActions(
  user: User | null,
  setUser: Dispatch<SetStateAction<User | null>>,
) {
  const signIn = useCallback(
    async (email: string, password: string) => {
      const signed = await apiSignIn(email, password);
      setLocalUser(signed.id);
      setUser(signed);
      return signed;
    },
    [setUser],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const created = await apiSignUp(email, password);
      setLocalUser(created.id);
      setUser(created);
      return created;
    },
    [setUser],
  );

  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      setLocalUser(null);
      setUser(null);
    }
  }, [setUser]);

  // Wipe the local database first: if it cannot be removed, the account
  // stays alive and the caller shows the failure instead of leaving a copy
  // of a deleted account on the device.
  const deleteAccount = useCallback(async () => {
    if (user) {
      await clearUserData(user.id);
    }
    await apiDeleteAccount();
    setLocalUser(null);
    setUser(null);
  }, [user, setUser]);

  return { signIn, signUp, signOut, deleteAccount };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, loading } = useCurrentUser();

  // Sync only for a signed-in account: the anonymous workspace never leaves
  // the browser. A failed initial sync stays silent; the next mutation or
  // reload retries.
  useEffect(() => {
    if (loading) {
      return;
    }
    if (user) {
      enableSync();
      initialSync().catch(() => undefined);
    } else {
      disableSync();
    }
  }, [user, loading]);

  const { signIn, signUp, signOut, deleteAccount } = useAuthActions(
    user,
    setUser,
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signOut,
      deleteAccount,
    }),
    [user, loading, signIn, signUp, signOut, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
