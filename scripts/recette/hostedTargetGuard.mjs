// Guard against every accidental connection to the real association project.
// Client-side code MUST NOT import this module; it is for trusted operator scripts.
export const REAL_NDJOCKA_PROJECT_REF = 'rfsjnuvtbqqgxlkbpeee';

export function verifyHostedRecetteTarget({ ref, url, confirmation }) {
  if (confirmation !== 'SYNTHETIC_ONLY') {
    throw new Error('Missing explicit synthetic-only execution flag');
  }
  if (!/^[a-z0-9]{20}$/.test(ref || '') || ref === REAL_NDJOCKA_PROJECT_REF) {
    throw new Error('Refusing missing or real Supabase project identifier');
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Invalid Supabase API URL');
  }
  if (parsed.protocol !== 'https:' ||
      parsed.origin !== 'https://' + ref + '.supabase.co' ||
      parsed.pathname !== '/' ||
      parsed.search || parsed.hash) {
    throw new Error('Supabase URL does not match the authorized isolated target');
  }
  return true;
}
