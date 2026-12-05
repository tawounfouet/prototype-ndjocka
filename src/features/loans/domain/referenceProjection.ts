/**
 * Indicative spreadsheet-reference projection, not an approved contractual engine.
 * Values are integer euro cents and integer basis points (5% = 500).
 * Decisions LOAN-DEC-01/03/04 remain PENDING.
 */
export interface HypotheticalRepayment {
  month: number;
  amountCents: number;
}

export interface ReferenceProjectionRow {
  month: number;
  principalBeforeCents: number;
  principalRepaidCents: number;
  principalAfterCents: number;
  interestCents: number;
  accumulatedInterestCents: number;
  hypothetical: true;
  ruleVersion: 'excel-reference-draft';
}

export function parseEuroCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/[\u00a0\u202f]/g, ' ');
  if (!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[,.]\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.replace(/ /g, '').replace(',', '.').split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function parsePercentBasisPoints(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const bps = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(bps) && bps >= 0 && bps <= 10000 ? bps : null;
}

export function formatCents(value: number): string {
  if (!Number.isSafeInteger(value)) throw new RangeError('Montant invalide');
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(value / 100);
}

export function validIsoDate(raw: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 1900 && y <= 2100 && date.getUTCFullYear() === y &&
    date.getUTCMonth() + 1 === m && date.getUTCDate() === d;
}

export function buildReferenceProjection(
  principalCents: number,
  monthlyRateBasisPoints: number,
  months: number,
  repayments: HypotheticalRepayment[] = []
): ReferenceProjectionRow[] {
  if (!Number.isSafeInteger(principalCents) || principalCents <= 0 ||
      !Number.isSafeInteger(monthlyRateBasisPoints) ||
      monthlyRateBasisPoints < 0 || monthlyRateBasisPoints > 10000 ||
      !Number.isInteger(months) || months < 1 || months > 12) {
    throw new RangeError('Paramètres de simulation invalides');
  }
  const byMonth = new Map<number, number>();
  for (const payment of repayments) {
    if (!Number.isInteger(payment.month) || payment.month < 1 || payment.month > months ||
        !Number.isSafeInteger(payment.amountCents) || payment.amountCents <= 0) {
      throw new RangeError('Remboursement hypothétique invalide');
    }
    const sum = (byMonth.get(payment.month) ?? 0) + payment.amountCents;
    if (!Number.isSafeInteger(sum)) throw new RangeError('Montant trop élevé');
    byMonth.set(payment.month, sum);
  }
  let remaining = principalCents;
  let accumulatedInterest = 0;
  const rows: ReferenceProjectionRow[] = [];
  for (let month = 1; month <= months; month += 1) {
    const principalBeforeCents = remaining;
    const principalRepaidCents = byMonth.get(month) ?? 0;
    if (principalRepaidCents > remaining) {
      throw new RangeError('Le remboursement hypothétique dépasse le capital restant');
    }
    remaining -= principalRepaidCents;
    // Provisional half-up cent rounding. Must be approved before financial usage.
    const interestCents = Number(
      (BigInt(remaining) * BigInt(monthlyRateBasisPoints) + 5000n) / 10000n
    );
    accumulatedInterest += interestCents;
    if (!Number.isSafeInteger(accumulatedInterest)) throw new RangeError('Total trop élevé');
    rows.push({
      month, principalBeforeCents, principalRepaidCents,
      principalAfterCents: remaining, interestCents,
      accumulatedInterestCents: accumulatedInterest,
      hypothetical: true, ruleVersion: 'excel-reference-draft'
    });
  }
  return rows;
}
