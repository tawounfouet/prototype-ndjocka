import { createClient } from '@supabase/supabase-js';

// Vite embeds ONLY public values. Never expose a secret/service_role key in VITE_*.
const url = import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

const LOOPBACK_URL = 'http://127.0.0.1:54321/';

function isLoopbackUrl(value) {
  if (typeof value !== 'string' || !value) return false;
  try { return new URL(value).href === LOOPBACK_URL; } catch { return false; }
}

function validProjectUrl(value) {
  if (typeof value !== 'string' || !value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || (import.meta.env.DEV && isLoopbackUrl(value));
  } catch { return false; }
}

// Only the explicitly allowed local development URL is labelled as a synthetic test stack.
export const isLocalRecette = Boolean(import.meta.env.DEV && isLoopbackUrl(url));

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
