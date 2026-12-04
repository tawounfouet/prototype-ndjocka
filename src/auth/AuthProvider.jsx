import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { resolveAccess } from './accessPolicy';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    loading: isSupabaseConfigured, user: null, role: 'none', error: null
  });

  const refresh = useCallback(async () => {
    if (!supabase) { setState({ loading: false, user: null, role: 'none', error: null }); return; }
    try {
      // getUser verifies the signed-in user against Supabase Auth, unlike a bare local session.
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError && !userData?.user) {
        setState({ loading: false, user: null, role: 'none', error: null });
        return;
      }
      const user = userData?.user;
      if (!user) {
        setState({ loading: false, user: null, role: 'none', error: null });
        return;
      }

      // Database grants only SELECT of the authenticated user's own row via RLS.
      const { data: membership, error: roleError } = await supabase
        .from('ndjocka_access')
        .select('user_id, role, status')
        .eq('user_id', user.id)
        .maybeSingle();
      setState({
        loading: false,
        user,
        role: roleError ? 'none' : resolveAccess(user, membership),
        error: roleError ? 'Vérification des habilitations indisponible. Contactez un administrateur.' : null
      });
    } catch {
      setState({ loading: false, user: null, role: 'none', error: 'Service d’authentification temporairement indisponible.' });
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const guardedRefresh = async () => { if (alive) await refresh(); };
    void guardedRefresh();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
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
    if (!error) setState({ loading: false, user: null, role: 'none', error: null });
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
