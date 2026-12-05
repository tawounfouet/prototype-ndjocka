import { describe, it, expect } from 'vitest';
import { classifyVisibleLoanSet } from './loanProvenance';

const testLoan = {
  loan_ref: 'TEST-LOAN-001', member_ref: 'M001-99',
  source_status: 'SYNTHETIC_RECETTE', source_kind: 'app'
};
describe('read-only loan source provenance', () => {
  it('distinguishes hosted synthetic loans only with complete provenance', () => {
    expect(classifyVisibleLoanSet([testLoan])).toBe('hosted_synthetic');
    expect(classifyVisibleLoanSet([testLoan, {
      ...testLoan, loan_ref: 'TEST-LOAN-002', member_ref: 'M002-99'
    }])).toBe('hosted_synthetic');
  });
  it('never classifies mixed historical rows as exclusively fictional', () => {
    const historical = {
      loan_ref: 'P001-26', member_ref: 'M001-26',
      source_kind: 'historical', source_status: 'OUVERT'
    };
    expect(classifyVisibleLoanSet([testLoan, historical])).toBe('mixed_unverified');
    expect(classifyVisibleLoanSet([historical])).toBe('historical_uncertified');
  });
  it('does not trust a reference without the synthetic marker', () => {
    expect(classifyVisibleLoanSet([{...testLoan, source_status: null}]))
      .toBe('connected_uncertified');
    expect(classifyVisibleLoanSet([{...testLoan, member_ref: 'M001-26'}]))
      .toBe('connected_uncertified');
    expect(classifyVisibleLoanSet([])).toBe('unknown');
  });
});
