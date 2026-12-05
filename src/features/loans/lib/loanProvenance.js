/** Data-origin classifier: no backend inference or contractual conclusion. */
const isSynthetic = (loan) =>
  loan?.source_status === 'SYNTHETIC_RECETTE' &&
  /^TEST-LOAN-[0-9]+$/.test(String(loan?.loan_ref || '')) &&
  /^M[0-9]{3}-99$/.test(String(loan?.member_ref || ''));

export function classifyVisibleLoanSet(loans = []) {
  if (!Array.isArray(loans) || loans.length === 0) return 'unknown';
  const synthetic = loans.filter(isSynthetic).length;
  const historical = loans.filter((loan) => loan?.source_kind === 'historical').length;
  if (synthetic === loans.length) return 'hosted_synthetic';
  if (synthetic > 0) return 'mixed_unverified';
  if (historical === loans.length) return 'historical_uncertified';
  if (historical > 0) return 'mixed_unverified';
  return 'connected_uncertified';
}
