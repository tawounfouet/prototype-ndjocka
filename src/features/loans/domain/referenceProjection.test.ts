import { describe, expect, it } from 'vitest';
import {
  parseEuroCents, parsePercentBasisPoints, formatCents,
  validIsoDate, buildReferenceProjection
} from './referenceProjection';

describe('valeurs monétaires exactes et dates civiles', () => {
  it('parse euros, espaces et décimales sans parseFloat laxiste', () => {
    expect(parseEuroCents('1 000,50')).toBe(100050);
    expect(parseEuroCents('1000.5')).toBe(100050);
    expect(parseEuroCents('52,63')).toBe(5263);
    expect(parseEuroCents('12foo')).toBeNull();
    expect(parseEuroCents('1.000,00')).toBeNull();
    expect(parseEuroCents('-2')).toBeNull();
    expect(parseEuroCents('')).toBeNull();
  });
  it('accepte les taux en pourcentage en basis points sans ambiguïté', () => {
    expect(parsePercentBasisPoints('5')).toBe(500);
    expect(parsePercentBasisPoints('5,25')).toBe(525);
    expect(parsePercentBasisPoints('0.05')).toBe(5);
    expect(parsePercentBasisPoints('150')).toBeNull();
    expect(parsePercentBasisPoints('-5')).toBeNull();
  });
  it('ne fabrique pas une date invalide ni une devise métier approuvée', () => {
    expect(validIsoDate('2026-02-28')).toBe(true);
    expect(validIsoDate('2026-02-29')).toBe(false);
    expect(validIsoDate('26 nov. 2026')).toBe(false);
    expect(formatCents(5263)).toContain('52,63');
  });
});

describe('projection indicative selon la base résiduelle Excel', () => {
  it('sans paiement: 1000 EUR a 5% produit 50 EUR par mois', () => {
    const rows = buildReferenceProjection(100000, 500, 12);
    expect(rows).toHaveLength(12);
    expect(rows[0].interestCents).toBe(5000);
    expect(rows[11].accumulatedInterestCents).toBe(60000);
    expect(rows[0].ruleVersion).toBe('excel-reference-draft');
  });
  it('un remboursement de 400 EUR ramene capital à 600 EUR et intérêt à 30 EUR', () => {
    const rows = buildReferenceProjection(100000, 500, 2, [{ month: 1, amountCents: 40000 }]);
    expect(rows[0]).toMatchObject({
      principalBeforeCents: 100000, principalRepaidCents: 40000,
      principalAfterCents: 60000, interestCents: 3000
    });
    expect(rows[1].interestCents).toBe(3000);
  });
  it('aggrege deux remboursements dans le meme mois avant calcul des interets', () => {
    const rows = buildReferenceProjection(100000, 500, 1, [
      { month: 1, amountCents: 40000 }, { month: 1, amountCents: 10000 }
    ]);
    expect(rows[0].principalAfterCents).toBe(50000);
    expect(rows[0].interestCents).toBe(2500);
  });
  it('ne facture aucun interet sur le mois d un remboursement integral', () => {
    const rows = buildReferenceProjection(100000, 500, 2, [{ month: 1, amountCents: 100000 }]);
    expect(rows.map((r) => r.interestCents)).toEqual([0, 0]);
  });
  it('refuse un trop-percu de 13 centimes plutot que de le masquer', () => {
    expect(() => buildReferenceProjection(5250, 500, 1, [
      { month: 1, amountCents: 5263 }
    ])).toThrow(/dépasse/);
  });
  it('refuse les parametres invalides', () => {
    expect(() => buildReferenceProjection(0, 500, 1)).toThrow();
    expect(() => buildReferenceProjection(100000, 500, 13)).toThrow();
    expect(() => buildReferenceProjection(100000, 500, 1, [{ month: 0, amountCents: 20 }])).toThrow();
  });
});
