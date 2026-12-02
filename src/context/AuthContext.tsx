import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';
import {
  createOrCompleteUserRegistration,
  fetchUserProfile,
  seedFlagshipPortfolio,
  updateOwnContactInfo,
} from '../services/marketplaceService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type UserPrivateInfo,
  type UserProfile,
} from '../types/marketplace';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  authReady: boolean;
  profileLoading: boolean;
  needsOnboarding: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  completeRegistration: (data: {
    role: 'corporate' | 'landlord';
    displayName: string;
    companyName: string;
    phone?: string;
    businessAddress?: string;
    registrationNumber?: string;
  }) => Promise<void>;
  saveContactInfo: (data: {
    displayName: string;
    companyName: string;
    phone?: string;
    businessAddress?: string;
    registrationNumber?: string;
  }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdminRecord, setIsAdminRecord] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfileForUser = useCallback(async (user: User) => {
    setProfileLoading(true);
    try {
      const isBootstrappedAdmin =
        Boolean(user.emailVerified) &&
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let result = await fetchUserProfile(user.uid);

      if (!result.profile && isBootstrappedAdmin) {
        await createOrCompleteUserRegistration({
          uid: user.uid,
          displayName: user.displayName || 'Platform Administrator',
          companyName: 'Meridian Commercial Administration',
          role: 'admin',
          email: user.email || BOOTSTRAPPED_ADMIN_EMAIL,
          isAdminBootstrap: true,
        });
        result = await fetchUserProfile(user.uid);
      }

      if (isBootstrappedAdmin || result.isAdminRecord || result.profile?.role === 'admin') {
        void seedFlagshipPortfolio({
          adminId: user.uid,
          adminName: result.profile?.displayName || user.displayName || 'Platform Admin',
        }).catch(() => undefined);
      }

      setProfile(result.profile);
      setPrivateInfo(result.privateInfo);
      setIsAdminRecord(result.isAdminRecord || isBootstrappedAdmin);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load user profile.');
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void loadProfileForUser(user);
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdminRecord(false);
        setProfileLoading(false);
      }
    });
    return () => unsubscribe();
  }, [loadProfileForUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in could not be completed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const completeRegistration = useCallback(
    async (data: {
      role: 'corporate' | 'landlord';
      displayName: string;
      companyName: string;
      phone?: string;
      businessAddress?: string;
      registrationNumber?: string;
    }) => {
      if (!firebaseUser) return;
      setProfileLoading(true);
      setAuthError(null);
      try {
        await createOrCompleteUserRegistration({
          uid: firebaseUser.uid,
          displayName: data.displayName,
          companyName: data.companyName,
          role: data.role,
          email: firebaseUser.email || '',
          phone: data.phone,
          businessAddress: data.businessAddress,
          registrationNumber: data.registrationNumber,
        });
        await loadProfileForUser(firebaseUser);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Registration failed.');
        setProfileLoading(false);
      }
    },
    [firebaseUser, loadProfileForUser]
  );

  const saveContactInfo = useCallback(
    async (data: {
      displayName: string;
      companyName: string;
      phone?: string;
      businessAddress?: string;
      registrationNumber?: string;
    }) => {
      if (!firebaseUser) return;
      await updateOwnContactInfo({
        uid: firebaseUser.uid,
        displayName: data.displayName,
        companyName: data.companyName,
        email: privateInfo?.email || firebaseUser.email || '',
        phone: data.phone,
        businessAddress: data.businessAddress,
        registrationNumber: data.registrationNumber,
      });
      await loadProfileForUser(firebaseUser);
    },
    [firebaseUser, privateInfo?.email, loadProfileForUser]
  );

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await loadProfileForUser(firebaseUser);
    }
  }, [firebaseUser, loadProfileForUser]);

  const isAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    (firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
      isAdminRecord ||
      profile?.role === 'admin');

  const needsOnboarding = Boolean(firebaseUser && authReady && !profileLoading && !profile);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateInfo,
        isAdmin,
        authReady,
        profileLoading,
        needsOnboarding,
        authError,
        signInWithGoogle,
        signOutUser,
        completeRegistration,
        saveContactInfo,
        refreshProfile,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
