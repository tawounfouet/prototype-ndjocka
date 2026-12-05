import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { resolveAccess } from './accessPolicy';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    loading: isSupabaseConfigured, user: null, role: 'none', error: null
  });

  // Ignore out-of-order network responses, especially those racing with sign-out.
  const requestEpoch = useRef(0);
  const refresh = useCallback(async () => {
    const epoch = ++requestEpoch.current;
    const commit = (next) => { if (epoch === requestEpoch.current) setState(next); };
    if (!supabase) { commit({ loading: false, user: null, role: 'none', error: null }); return; }
    try {
      // getUser verifies the signed-in user against Supabase Auth, unlike a bare local session.
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        commit({ loading: false, user: null, role: 'none', error: 'Impossible de vérifier l’identité auprès de Supabase.' });
        return;
      }
      const user = userData?.user;
      if (!user) {
        commit({ loading: false, user: null, role: 'none', error: null });
        return;
      }

      // Database grants only SELECT of the authenticated user's own row via RLS.
      const { data: membership, error: roleError } = await supabase
        .from('ndjocka_access')
        .select('user_id, role, status')
        .eq('user_id', user.id)
        .maybeSingle();
      commit({
        loading: false,
        user,
        role: roleError ? 'none' : resolveAccess(user, membership),
        error: roleError ? 'Vérification des habilitations indisponible. Contactez un administrateur.' : null
      });
    } catch {
      commit({ loading: false, user: null, role: 'none', error: 'Service d’authentification temporairement indisponible.' });
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const guardedRefresh = async () => { if (alive) await refresh(); };
    void guardedRefresh();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        requestEpoch.current += 1;
        setState({ loading: false, user: null, role: 'none', error: null });
      } else if (['SIGNED_IN', 'USER_UPDATED', 'PASSWORD_RECOVERY', 'TOKEN_REFRESHED'].includes(event)) {
        // Avoid awaiting any Supabase operation synchronously in this callback.
        queueMicrotask(() => { if (alive) void guardedRefresh(); });
      }
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, [refresh]);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) return { error: new Error('Supabase non configuré') };
    const result = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (!result.error) await refresh();
    return result;
  }, [refresh]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (!error) {
      requestEpoch.current += 1;
      setState({ loading: false, user: null, role: 'none', error: null });
    }
    return error;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { error: new Error('Supabase non configuré') };
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/' }
    });
  }, []);

  const sendPasswordReset = useCallback(async (email) => {
    if (!supabase) return { error: new Error('Supabase non configuré') };
    return supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin + '/?reset-password=1'
    });
  }, []);

  const updatePassword = useCallback(async (password) => {
    if (!supabase) return { error: new Error('Supabase non configuré') };
    return supabase.auth.updateUser({ password });
  }, []);

  return <AuthContext.Provider value={{
    ...state,
    configured: isSupabaseConfigured,
    signIn, signInWithGoogle, signOut, refresh, sendPasswordReset, updatePassword
  }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth requires AuthProvider');
  return value;
}
