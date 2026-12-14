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
import { setLocalUser } from '../local/store';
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
function useAuthActions(setUser: Dispatch<SetStateAction<User | null>>) {
  const signIn = useCallback(async (email: string, password: string) => {
    const signed = await apiSignIn(email, password);
    setLocalUser(signed.id);
    setUser(signed);
    return signed;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const created = await apiSignUp(email, password);
    setLocalUser(created.id);
    setUser(created);
    return created;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      setLocalUser(null);
      setUser(null);
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    await apiDeleteAccount();
    setLocalUser(null);
    setUser(null);
  }, []);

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

  const { signIn, signUp, signOut, deleteAccount } = useAuthActions(setUser);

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
