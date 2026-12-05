/**
 * Restricted dashboard source reader. All tables are SELECT-only, using the
 * caller's public Supabase client and Auth session (RLS). No service key.
 */
const MAX_ROWS = 5000;
const PAGE_SIZE = 50;
const LOAN_COLUMNS = [
  'loan_ref', 'member_ref', 'principal_initial', 'source_status',
  'source_loan_on', 'source_repaid_control_cents', 'source_balance_control_cents',
  'source_kind', 'currency_code'
].join(',');
const REPAYMENT_COLUMNS = [
  'repayment_ref','loan_ref','member_ref','source_paid_on',
  'principal_amount','source_kind','source_control','source_row'
].join(',');
const ISSUE_COLUMNS = 'issue_code,loan_ref,delta_cents,review_status';

export async function fetchAllSourceRows(client, table, columns, orderField, maxRows = MAX_ROWS) {
  if (!client || typeof client.from !== 'function') throw new Error('Supabase indisponible');
  const results = [];
  let expected = null;
  let page = 0;
  do {
    const {data,error,count} = await client.from(table)
      .select(columns,{count:'exact'})
      .order(orderField,{ascending:true})
      .range(page * PAGE_SIZE,(page+1)*PAGE_SIZE-1);
    if (error) throw error;
    if (!Number.isSafeInteger(count) || count < 0 || count > maxRows)
      throw new Error('Total des lignes source inconnu ou excessif');
    if (expected !== null && count !== expected)
      throw new Error('Lot source modifié pendant la pagination');
    expected = count;
    if (!Array.isArray(data)) throw new Error('Réponse source invalide');
    if (!data.length && results.length < expected)
      throw new Error('Pagination source incomplète');
    results.push(...data);
    if (results.length > expected) throw new Error('Pagination source incohérente');
    page++;
  } while (results.length < expected);
  if (new Set(results.map(row=>row[orderField])).size !== results.length)
    throw new Error('Références source répétées');
  return results;
}

export async function fetchDashboardSource(client) {
  if (!client || typeof client.from !== 'function') throw new Error('Supabase non configuré');
  const [loans,repayments,issues,memberCountResult] = await Promise.all([
    fetchAllSourceRows(client,'ndjocka_historical_loans',LOAN_COLUMNS,'loan_ref'),
    fetchAllSourceRows(client,'ndjocka_historical_repayments',REPAYMENT_COLUMNS,'repayment_ref'),
    fetchAllSourceRows(client,'ndjocka_historical_import_issues',ISSUE_COLUMNS,'issue_code'),
    client.from('ndjocka_members').select('member_ref',{count:'exact',head:true})
  ]);
  if (memberCountResult.error) throw memberCountResult.error;
  const memberCount=memberCountResult.count;
  if (!Number.isSafeInteger(memberCount) || memberCount < 1)
    throw new Error('Référentiel non accessible, autorisation administrateur requise');
  if (loans.length===0) throw new Error('Aucun historique financier autorisé ou disponible');
  return {loans,repayments,issues,memberCount};
}
