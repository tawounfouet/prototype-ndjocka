import { createClient } from '@supabase/supabase-js';
import { allowedSupabaseUrl, isSupabaseLoopback } from './supabaseUrlPolicy';

// Vite embeds ONLY public values. Never expose a secret/service_role key in VITE_*.
const url = import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

// Local context is never inferred from an arbitrary HTTP endpoint.
export const isLocalRecette = Boolean(import.meta.env.DEV && isSupabaseLoopback(url));

export const isSupabaseConfigured = Boolean(allowedSupabaseUrl(url, import.meta.env.DEV) && key);
export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
