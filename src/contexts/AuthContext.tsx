import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { isFirebaseConfigured } from '../config/firebase';

export interface AppUser {
  uid: string;
  email: string | null;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  getIdToken: () => Promise<string>;
  isLocalMode: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const LOCAL_USER_KEY = 'myinternlog_local_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const isLocalMode = !isFirebaseConfigured();

  useEffect(() => {
    if (isLocalMode) {
      const stored = localStorage.getItem(LOCAL_USER_KEY);
      if (stored) {
        try {
          setUser(JSON.parse(stored));
        } catch {
          setUser(null);
        }
      }
      setLoading(false);
      return;
    }

    try {
      const unsubscribe = onAuthStateChanged(auth, (u: User | null) => {
        if (u) {
          setUser({ uid: u.uid, email: u.email });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    } catch {
      // If auth listener fails, fallback to local
      setLoading(false);
    }
  }, [isLocalMode]);

  const signIn = async (email: string, password: string) => {
    if (isLocalMode) {
      if (!email || !password) throw new Error('Please enter email and password.');
      if (password.length < 6) throw new Error('Password must be at least 6 characters.');
      const localUser: AppUser = {
        uid: 'user_' + btoa(email.toLowerCase()).replace(/=/g, '').slice(0, 16),
        email: email.toLowerCase(),
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
      setUser(localUser);
      return;
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    setUser({ uid: cred.user.uid, email: cred.user.email });
  };

  const signUp = async (email: string, password: string) => {
    if (isLocalMode) {
      if (!email || !password) throw new Error('Please enter email and password.');
      if (password.length < 6) throw new Error('Password must be at least 6 characters.');
      const localUser: AppUser = {
        uid: 'user_' + btoa(email.toLowerCase()).replace(/=/g, '').slice(0, 16),
        email: email.toLowerCase(),
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
      setUser(localUser);
      return;
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    setUser({ uid: cred.user.uid, email: cred.user.email });
  };

  const signOut = async () => {
    if (isLocalMode) {
      localStorage.removeItem(LOCAL_USER_KEY);
      setUser(null);
      return;
    }
    await firebaseSignOut(auth);
    setUser(null);
  };

  const resetPassword = async (email: string) => {
    if (isLocalMode) {
      if (!email) throw new Error('Please enter your email address.');
      return;
    }
    await sendPasswordResetEmail(auth, email);
  };

  const getIdToken = async (): Promise<string> => {
    if (!user) throw new Error('Not authenticated');
    if (isLocalMode) {
      return 'demo-local-token-' + user.uid;
    }
    if (auth.currentUser) {
      return auth.currentUser.getIdToken();
    }
    return 'demo-token';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        getIdToken,
        isLocalMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
