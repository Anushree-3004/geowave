import React, {createContext, useContext, useEffect, useRef, useState} from 'react';
import type {AuthState, UserDoc} from '../types';
import {onAuthStateChanged, getUserDoc} from '../services/auth.service';
import {firestore} from '../config/firebase';

// Global flag to pause auth listener during seeding
let _seedingLock = false;
export function setSeedingLock(locked: boolean) {
  _seedingLock = locked;
}

const AuthContext = createContext<AuthState>({
  user: null,
  userDoc: null,
  loading: true,
  error: null,
});

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [state, setState] = useState<AuthState>({
    user: null,
    userDoc: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(async user => {
      // Skip auth state changes while seeding is in progress
      if (_seedingLock) {
        return;
      }

      if (!user) {
        setState({user: null, userDoc: null, loading: false, error: null});
        return;
      }

      try {
        const userDoc = await getUserDoc(user.uid);
        setState({user, userDoc, loading: false, error: null});
      } catch (err) {
        setState({
          user,
          userDoc: null,
          loading: false,
          error: 'Failed to load user profile',
        });
      }
    });

    return unsubscribeAuth;
  }, []);

  // Listen for real-time changes to the user document (e.g., role changes)
  useEffect(() => {
    if (!state.user) {
      return;
    }

    const unsubscribe = firestore
      .collection('users')
      .doc(state.user.uid)
      .onSnapshot(doc => {
        if (doc.exists) {
          setState(prev => ({...prev, userDoc: doc.data() as UserDoc}));
        }
      });

    return unsubscribe;
  }, [state.user?.uid]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
