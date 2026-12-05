/**
 * Read-only Supabase adapters for the NDJOCKA loans vertical slice.
 * No mutations, privileged tokens, or local demo data.
 */
const MEMBER_DIRECTORY_COLS =
  'member_ref,first_name,last_name,association_function,phone_raw,email,city,joined_year,profile_complete_source';
const MEMBER_PICKER_COLS = 'member_ref,first_name,last_name,association_function';
const LOAN_COLUMNS = [
  'id', 'loan_ref', 'member_ref', 'principal_initial', 'currency_code',
  'monthly_rate_fraction', 'granted_on', 'disbursed_on', 'due_on',
  'status', 'source_status', 'source_ref', 'source_kind', 'created_at'
].join(',');

export function classifyLoanDataError(error) {
  if (!error) return { kind: 'unknown', message: 'Erreur inconnue.' };
  const code = String(error.code || '');
  const status = Number(error.status || 0);
  if (code === 'NOT_CONFIGURED') {
    return { kind: 'not_configured', message: 'Supabase non configuré.' };
  }
  if (['PGRST205', 'PGRST202', '42P01'].includes(code)) {
    return { kind: 'schema_missing', message: 'Module Prêts non activé : schéma financier absent.' };
  }
  if (status === 401 || status === 403 || code === '42501' || code === 'PGRST301') {
    return { kind: 'permission_denied', message: 'Accès non autorisé.' };
  }
  if (error instanceof TypeError || status === 0 || !status) {
    return { kind: 'network_error', message: 'Connexion au serveur indisponible.' };
  }
  return { kind: 'server_error', message: 'La lecture des données est indisponible.' };
}

function requireClient(client) {
  if (!client) {
    const error = new Error('Supabase non configuré');
    error.code = 'NOT_CONFIGURED';
    throw error;
  }
}

export function memberOption(row) {
  return {
    memberRef: row.member_ref,
    displayName: [row.first_name, row.last_name].filter(Boolean).join(' ').trim() || 'Identité à compléter',
    associationFunction: row.association_function ?? null
  };
}

export async function listAdminMembers(client, { purpose = 'picker' } = {}) {
  requireClient(client);
  const columns = purpose === 'directory' ? MEMBER_DIRECTORY_COLS : MEMBER_PICKER_COLS;
  const { data, error } = await client
    .from('ndjocka_members')
    .select(columns)
    .order('member_ref', { ascending: true })
    .limit(500);
  if (error) throw error;
  return purpose === 'directory' ? (data ?? []) : (data ?? []).map(memberOption);
}

export async function listLoanSummaries(client, { page = 0, pageSize = 12 } = {}) {
  requireClient(client);
  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(pageSize) ||
      pageSize < 1 || pageSize > 50) throw new RangeError('Pagination invalide');
  const from = page * pageSize;
  const { data, error, count } = await client
    .from('ndjocka_loans')
    .select(LOAN_COLUMNS, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + pageSize - 1);
  if (error) throw error;
  return { items: data ?? [], total: count ?? null, page, pageSize, readOnly: true };
}

// Do not expose a create/update/delete helper: loan writes remain NO-GO.

// Synthetic identities reside in a separate table; the real directory stays at 23 rows.
// This query uses the same admin-only RLS context as ndjocka_loans.
export async function listRecetteMembers(client) {
  requireClient(client);
  const { data, error } = await client.from('ndjocka_recette_members')
    .select('member_ref,display_name').order('member_ref', { ascending: true }).limit(10);
  if (error) throw error;
  return (data ?? []).map(row => ({
    memberRef: row.member_ref,
    displayName: row.display_name,
    associationFunction: 'Recette fictive',
    isSynthetic: true
  }));
}
