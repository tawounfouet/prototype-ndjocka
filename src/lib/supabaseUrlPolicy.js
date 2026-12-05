export const SUPABASE_LOCAL_API = 'http://127.0.0.1:54321/';

export function isSupabaseLoopback(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  try {
    return new URL(value).href === SUPABASE_LOCAL_API;
  } catch {
    return false;
  }
}

export function allowedSupabaseUrl(value, dev = false) {
  if (typeof value !== 'string' || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || (dev && isSupabaseLoopback(value));
  } catch {
    return false;
  }
}
