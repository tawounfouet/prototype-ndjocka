import { describe, expect, it } from 'vitest';
import { aggregateVisibleLoans, loanStatusLabel } from './loanInsights';

describe('synthèse du portefeuille visible - sans inventer des soldes', () => {
  it('agrège uniquement les prêts de la page autorisée, en centimes EUR', () => {
    const result = aggregateVisibleLoans([
      { loan_ref: 'TEST-LOAN-001', member_ref: 'M001-99', principal_initial: '1000.00', currency_code: 'EUR' },
      { loan_ref: 'TEST-LOAN-002', member_ref: 'M002-99', principal_initial: '500.00', currency_code: 'EUR' }
    ]);
    expect(result).toMatchObject({
      displayed: 2, beneficiaries: 2, totalCents: 150000, excluded: 0
    });
    expect(result.chartData.map((item) => item.amount)).toEqual([1000, 500]);
  });

  it('n additionne jamais une devise différente, une valeur absente ou invalide', () => {
    const result = aggregateVisibleLoans([
      { member_ref: 'M-1', currency_code: 'EUR', principal_initial: null },
      { member_ref: 'M-1', currency_code: 'XAF', principal_initial: '1000' },
      { member_ref: 'M-2', currency_code: 'EUR', principal_initial: '-50' },
      { member_ref: 'M-3', currency_code: 'EUR', principal_initial: '0.10' }
    ]);
    expect(result).toMatchObject({
      displayed: 4, beneficiaries: 3, totalCents: 10, excluded: 3
    });
  });

  it('est neutre pour une page vide et borne le graphique', () => {
    expect(aggregateVisibleLoans([])).toMatchObject({ displayed: 0, totalCents: 0 });
    const result = aggregateVisibleLoans(
      Array.from({ length: 10 }, (_, i) => ({
        loan_ref: String(i), currency_code: 'EUR', principal_initial: 1
      }))
    );
    expect(result.chartData).toHaveLength(8);
    expect(result.extraChartEntries).toBe(2);
  });

  it('conserve les statuts comme informations descriptives', () => {
    expect(loanStatusLabel('approved_not_disbursed')).toBe('approved not disbursed');
    expect(loanStatusLabel(null)).toBe('Statut à confirmer');
  });
});
