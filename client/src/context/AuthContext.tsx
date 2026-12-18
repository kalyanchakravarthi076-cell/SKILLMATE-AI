import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from 'react';
import { getFirebaseClient, isFirebaseConfigured } from '../auth/firebaseClient';
import {
  ensureUserProfile,
  updateUserProfileFields
} from '../db/firestoreRepository';
import {
  checkBackendHealth,
  clearStoredSessionToken,
  fetchCurrentSession,
  getStoredSessionToken,
  loginDemoStudentAccount,
  loginLocalAccount,
  patchBackendProfile,
  registerLocalAccount,
  setStoredSessionToken
} from '../services/apiClient';
import type { UserProfile } from '../types/domain';

export interface AuthSessionUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface AuthContextValue {
  user: AuthSessionUser | null;
  profile: UserProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  authMode: 'firebase' | 'local-backend';
  backendStorageMode: 'firestore' | 'local-json' | 'memory' | null;
  backendReachable: boolean;
  register: (params: {
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
  login: (params: { email: string; password: string }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfileData: (
    updates: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'college'
        | 'degree'
        | 'graduationYear'
        | 'targetRole'
        | 'currentSkills'
        | 'partialSkills'
        | 'experienceLevel'
      >
    >
  ) => Promise<void>;
  setProfileState: (next: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendStorageMode, setBackendStorageMode] = useState<
    'firestore' | 'local-json' | 'memory' | null
  >(null);
  const [backendReachable, setBackendReachable] = useState(false);

  const authMode: 'firebase' | 'local-backend' = isFirebaseConfigured
    ? 'firebase'
    : 'local-backend';

  useEffect(() => {
    void checkBackendHealth()
      .then((health) => {
        setBackendReachable(true);
        setBackendStorageMode(health.dependencies.storageMode ?? null);
      })
      .catch(() => {
        setBackendReachable(false);
        setBackendStorageMode(null);
      });
  }, []);

  useEffect(() => {
    if (isFirebaseConfigured) {
      const { auth } = getFirebaseClient();
      if (!auth) {
        setLoading(false);
        return;
      }

      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName
          });
          try {
            const loadedProfile = await ensureUserProfile({
              uid: firebaseUser.uid,
              email: firebaseUser.email ?? '',
              displayName: firebaseUser.displayName ?? 'Student Learner'
            });
            setProfile(loadedProfile);
          } catch {
            setProfile(null);
          }
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    }

    // Local backend session restoration when Firebase web config is absent
    const existingToken = getStoredSessionToken();
    if (!existingToken) {
      setLoading(false);
      return;
    }

    void fetchCurrentSession()
      .then((session) => {
        setUser({
          uid: session.user.uid,
          email: session.user.email ?? null,
          displayName: session.user.name ?? session.profile.displayName
        });
        setProfile(session.profile);
      })
      .catch(() => {
        clearStoredSessionToken();
        setUser(null);
        setProfile(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const register = useCallback(
    async ({ name, email, password }: { name: string; email: string; password: string }) => {
      if (isFirebaseConfigured) {
        const { auth } = getFirebaseClient();
        if (!auth) {
          throw new Error('Firebase is not configured yet. Set VITE_FIREBASE_* in .env.');
        }
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        const created = await ensureUserProfile({
          uid: cred.user.uid,
          email,
          displayName: name
        });
        setProfile(created);
        return;
      }

      const res = await registerLocalAccount({ name, email, password });
      setStoredSessionToken(res.token);
      setUser({
        uid: res.user.uid,
        email: res.user.email ?? email,
        displayName: res.user.name ?? name
      });
      setProfile(res.profile);
      setBackendReachable(true);
    },
    []
  );

  const login = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      if (isFirebaseConfigured) {
        const { auth } = getFirebaseClient();
        if (!auth) {
          throw new Error('Firebase is not configured yet. Set VITE_FIREBASE_* in .env.');
        }
        await signInWithEmailAndPassword(auth, email, password);
        return;
      }

      const res = await loginLocalAccount({ email, password });
      setStoredSessionToken(res.token);
      setUser({
        uid: res.user.uid,
        email: res.user.email ?? email,
        displayName: res.user.name ?? res.profile.displayName
      });
      setProfile(res.profile);
      setBackendReachable(true);
    },
    []
  );

  const loginDemo = useCallback(async () => {
    const res = await loginDemoStudentAccount();
    setStoredSessionToken(res.token);
    setUser({
      uid: res.user.uid,
      email: res.user.email ?? 'demo@skillmate.ai',
      displayName: res.user.name ?? res.profile.displayName
    });
    setProfile(res.profile);
    setBackendReachable(true);
  }, []);

  const logout = useCallback(async () => {
    clearStoredSessionToken();
    if (isFirebaseConfigured) {
      const { auth } = getFirebaseClient();
      if (auth) {
        await signOut(auth);
      }
    }
    setUser(null);
    setProfile(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!isFirebaseConfigured) {
      throw new Error(
        'Password reset emails require Firebase Authentication. In Local Mode, create a new account or launch the Demo Workspace.'
      );
    }
    const { auth } = getFirebaseClient();
    if (!auth) {
      throw new Error('Firebase is not configured yet.');
    }
    await sendPasswordResetEmail(auth, email);
  }, []);

  const updateProfileData = useCallback(
    async (updates: Parameters<AuthContextValue['updateProfileData']>[0]) => {
      if (!user) throw new Error('User not authenticated');

      if (!isFirebaseConfigured || backendStorageMode === 'firestore') {
        const updated = await patchBackendProfile(updates);
        if (isFirebaseConfigured && updates.displayName) {
          const { auth } = getFirebaseClient();
          if (auth?.currentUser) {
            await updateProfile(auth.currentUser, { displayName: updates.displayName });
          }
        }
        setProfile(updated);
        if (updates.displayName) {
          setUser((prev) => (prev ? { ...prev, displayName: updates.displayName ?? prev.displayName } : prev));
        }
        return;
      }

      const { auth } = getFirebaseClient();
      if (updates.displayName && auth?.currentUser) {
        await updateProfile(auth.currentUser, { displayName: updates.displayName });
      }
      await updateUserProfileFields(user.uid, updates);
      setProfile((prev) =>
        prev ? { ...prev, ...updates, updatedAt: new Date().toISOString() } : prev
      );
    },
    [user, backendStorageMode]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        firebaseReady: isFirebaseConfigured,
        authMode,
        backendStorageMode,
        backendReachable,
        register,
        login,
        loginDemo,
        logout,
        resetPassword,
        updateProfileData,
        setProfileState: setProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
