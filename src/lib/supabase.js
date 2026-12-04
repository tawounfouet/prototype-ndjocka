import { createClient } from '@supabase/supabase-js';

// Vite embeds ONLY public values. Never expose a secret/service_role key in VITE_*.
const url = import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

function validProjectUrl(value) {
  if (typeof value !== 'string' || !value) return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export const isSupabaseConfigured = Boolean(validProjectUrl(url) && key);
export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
