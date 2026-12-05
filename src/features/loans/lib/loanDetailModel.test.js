import { describe, expect, it } from 'vitest';
import {
  buildLoanDetailModel, sourceField, sourceMoney, sourceRate
} from './loanDetailModel';

const loan = {
  id: '00000000-0000-4000-8000-000000000001',
  loan_ref: 'TEST-LOAN-001',
  member_ref: 'M001-26',
  principal_initial: '1000.00',
  currency_code: 'EUR',
  monthly_rate_fraction: null,
  status: 'approved_not_disbursed',
  source_status: null,
  source_kind: 'fixture',
  source_ref: null,
  granted_on: null,
  disbursed_on: null,
  due_on: null,
  created_at: '2026-12-05T10:00:00Z'
};

describe('P1.1 - modèle de détail sans invention financière', () => {
  it('affiche le capital initial mais ne déduit ni solde ni échéancier', () => {
    const m = buildLoanDetailModel(loan);
    expect(m.reference.value).toBe('TEST-LOAN-001');
    expect(m.principal.value.replace(/\s/g, ' ')).toContain('1 000,00');
    expect(m.certifiedOutstandingBalance.state).toBe('unsupported');
    expect(m.certifiedSchedule.state).toBe('unsupported');
    expect(m.certifiedOutstandingBalance.value).toContain('Non disponible');
    expect(m.rate.value).toBe('À confirmer');
    expect(m.grantedOn.value).toBe('À confirmer');
    expect(m.disbursedOn.value).toBe('À confirmer');
    expect(m.dueOn.value).toBe('À confirmer');
  });

  it('présente le taux fractionnaire comme une source non certifiée', () => {
    expect(sourceRate('0.05000000')).toMatchObject({
      value: '5 %', state: 'source_unverified'
    });
    expect(sourceRate('0')).toMatchObject({
      value: '0 %', state: 'source_unverified'
    });
    expect(sourceRate(0.125).value).toBe('12,5 %');
    expect(sourceRate(null)).toMatchObject({ value: 'À confirmer', state: 'missing' });
  });

  it('rejette les taux mal formés, sans utiliser 5 % par défaut', () => {
    for (const value of ['abc', '5%', '-0.5', 'Infinity', '0.123456789', '', '  ']) {
      expect(sourceRate(value).state).toBe('missing');
    }
    const model = buildLoanDetailModel({ ...loan, monthly_rate_fraction: null });
    expect(model.rate.value).not.toContain('5 %');
  });

  it('préserve le montant et sa devise sans addition ni conversion', () => {
    expect(sourceMoney('500', 'EUR').value).toContain('500,00');
    expect(sourceMoney('1000.00', 'USD').state).toBe('source_unverified');
    for (const value of [null, '', '12foo', '-10', '1e6', '0', '10.123']) {
      expect(sourceMoney(value, 'EUR').state).toBe('missing');
    }
    expect(sourceMoney('1000.00', '')).toMatchObject({ state: 'missing' });
    expect(sourceMoney('1000.00', 'eur')).toMatchObject({ state: 'missing' });
  });

  it('ne fait pas passer une date technique pour une date d octroi', () => {
    const m = buildLoanDetailModel(loan);
    expect(m.registeredAt.value).toContain('2026-12-05');
    expect(m.grantedOn.value).toBe('À confirmer');
  });

  it('ne révèle aucune identité issue de fixtures de démonstration', () => {
    const unknown = buildLoanDetailModel(loan, []);
    expect(unknown.memberName.value).toBe('À confirmer');
    expect(unknown.memberRef.value).toBe('M001-26');
    const known = buildLoanDetailModel(loan, [
      { memberRef: 'M001-26', displayName: 'Membre autorisé' }
    ]);
    expect(known.memberName.value).toBe('Membre autorisé');
    expect(known.memberName.state).toBe('source_unverified');
    expect(buildLoanDetailModel(loan, [
      { memberRef: 'M001-26', displayName: 'Identité à compléter' }
    ]).memberName.value).toBe('À confirmer');
  });

  it('n assimile aucun statut à un solde, même soldé', () => {
    for (const status of ['settled', 'active', 'approved_not_disbursed', 'disputed']) {
      const m = buildLoanDetailModel({ ...loan, status });
      expect(m.status.state).toBe('source_unverified');
      expect(m.certifiedOutstandingBalance.state).toBe('unsupported');
    }
  });

  it('affiche le taux réellement fourni et conserve la provenance', () => {
    const m = buildLoanDetailModel({
      ...loan,
      monthly_rate_fraction: '0.05',
      granted_on: '2026-12-01',
      source_ref: 'SRC-123'
    });
    expect(m.rate.value).toBe('5 %');
    expect(m.grantedOn.value).toBe('2026-12-01');
    expect(m.sourceRef.value).toBe('SRC-123');
    expect(m.sourceKind.value).toBe('fixture');
  });

  it('conserve la réserve historique sans l imputer aux autres prêts', () => {
    expect(buildLoanDetailModel({
      ...loan, source_ref: 'P002-26'
    }).historicalIssue).toContain('HIST-001');
    expect(buildLoanDetailModel(loan).historicalIssue).toBeNull();
  });

  it('rejette les lignes sans identifiant et garde zéro distinct de null', () => {
    expect(() => buildLoanDetailModel(null)).toThrow(TypeError);
    expect(() => buildLoanDetailModel({})).toThrow(TypeError);
    expect(sourceField(0).value).toBe('0');
    expect(sourceField(null).value).toBe('À confirmer');
  });
});
