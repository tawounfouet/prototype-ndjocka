/**
 * Aggregate only the loans returned by the current RLS-protected API page.
 * Never infer an outstanding balance, contractual interest, or a portfolio total.
 */
function euroCents(loan) {
  if (loan?.currency_code !== 'EUR' || loan?.principal_initial == null ||
      loan.principal_initial === '') return null;
  const amount = Number(loan.principal_initial);
  if (!Number.isFinite(amount) || amount < 0) return null;
  const cents = Math.round(amount * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function aggregateVisibleLoans(loans = []) {
  const members = new Set();
  const valid = [];
  let totalCents = 0;
  let excluded = 0;
  for (const loan of loans) {
    if (loan?.member_ref) members.add(loan.member_ref);
    const cents = euroCents(loan);
    if (cents === null || !Number.isSafeInteger(totalCents + cents)) {
      excluded += 1;
      continue;
    }
    totalCents += cents;
    valid.push({
      loanLabel: String(loan.loan_ref || loan.source_ref || 'Référence inconnue'),
      amount: cents / 100
    });
  }
  return {
    displayed: loans.length,
    beneficiaries: members.size,
    totalCents,
    excluded,
    chartData: valid.slice(0, 8),
    extraChartEntries: Math.max(0, valid.length - 8)
  };
}

export function loanStatusLabel(value) {
  if (!value) return 'Statut à confirmer';
  return String(value).replace(/_/g, ' ');
}
