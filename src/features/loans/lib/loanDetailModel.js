/**
 * Read-only presentation model for a single RLS-authorized Supabase loan.
 * Never derive contractual balances, receipts, instalments or eligibility.
 */
import { loanStatusLabel } from './loanInsights';

const MISSING = 'À confirmer';
const UNAVAILABLE = 'Non disponible - données ou règles non certifiées';

function present(value) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

function missingField() {
  return { value: MISSING, state: 'missing', note: 'Champ absent ou inexploitable dans la source' };
}

export function sourceField(value, display) {
  if (!present(value)) return missingField();
  return {
    value: display === undefined ? String(value) : display,
    state: 'source_unverified',
    note: 'Valeur issue de la source, non certifiée'
  };
}

export function sourceRate(fraction) {
  if (!present(fraction)) return missingField();
  const literal = String(fraction).trim();
  // numeric(12,8) in the draft schema: fraction, never a percentage or a default.
  if (!/^\d+(?:\.\d{1,8})?$/.test(literal)) return missingField();
  const value = Number(literal);
  if (!Number.isFinite(value) || value < 0) return missingField();
  return sourceField(fraction, new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 6
  }).format(value * 100) + ' %');
}

export function sourceMoney(principal, currency) {
  if (!present(principal) || !/^[A-Z]{3}$/.test(String(currency ?? ''))) {
    return missingField();
  }
  const literal = String(principal).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(literal)) return missingField();
  const amount = Number(literal);
  if (!Number.isFinite(amount) || amount <= 0 ||
      !Number.isSafeInteger(Math.round(amount * 100))) return missingField();
  try {
    return sourceField(principal, new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount));
  } catch {
    return missingField();
  }
}

export function sourceCentsMoney(cents) {
  if (cents === null || cents === undefined || !/^\\d+$/.test(String(cents))) {
    return missingField();
  }
  const amount = Number(cents) / 100;
  if (!Number.isSafeInteger(Number(cents))) return missingField();
  return sourceField(cents, new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount));
}

export function unsupportedField(note) {
  return {
    value: UNAVAILABLE,
    state: 'unsupported',
    note: note || 'Aucun référentiel certifié disponible pour cette information'
  };
}

export function buildLoanDetailModel(loan, members = []) {
  if (!loan || !present(loan.id)) throw new TypeError('Prêt source invalide');
  // The member list has already been read under the current RLS context.
  const member = members.find((item) => item.memberRef === loan.member_ref);
  const knownName = member?.displayName === 'Identité à compléter'
    ? null : member?.displayName;
  return {
    id: loan.id,
    reference: sourceField(present(loan.loan_ref) ? loan.loan_ref : loan.source_ref),
    memberRef: sourceField(loan.member_ref),
    memberName: sourceField(knownName),
    principal: sourceMoney(loan.principal_initial, loan.currency_code),
    rate: sourceRate(loan.monthly_rate_fraction),
    status: sourceField(loan.status, loanStatusLabel(loan.status)),
    sourceStatus: sourceField(loan.source_status),
    grantedOn: sourceField(loan.granted_on),
    sourceLoanOn: sourceField(loan.source_loan_on),
    sourceRepaidControl: sourceCentsMoney(loan.source_repaid_control_cents),
    sourceBalanceControl: sourceCentsMoney(loan.source_balance_control_cents),
    disbursedOn: sourceField(loan.disbursed_on),
    dueOn: sourceField(loan.due_on),
    sourceKind: sourceField(loan.source_kind),
    sourceRef: sourceField(loan.source_ref),
    registeredAt: sourceField(loan.created_at),
    certifiedOutstandingBalance: unsupportedField('Aucun solde comptable certifié ni flux de remboursements validés'),
    certifiedSchedule: unsupportedField('Événements financiers et conventions contractuelles non certifiés'),
    certification: 'Aucun montant, taux, statut ou événement source ne vaut validation métier',
    historicalIssue: loan.source_ref === 'P002-26'
      ? 'HIST-001 : écart historique de 0,13 EUR à rapprocher. Solde non certifié.'
      : null
  };
}
