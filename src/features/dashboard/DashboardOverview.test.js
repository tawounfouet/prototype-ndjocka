import { describe, expect, it } from 'vitest';
import { filterDemoOperations } from './DashboardOverview';

const items = [
  { id: 1, type: 'cotisation', amount: 10, demoFY: 'FY26', demoMonth: 2 },
  { id: 2, type: 'cotisation', amount: 20, demoFY: 'FY26', demoMonth: 5 },
  { id: 3, type: 'epargne', amount: 30, demoFY: 'FY27', demoMonth: 5 },
  { id: 4, type: 'pret', amount: 40 } // fixture legacy Nov FY26
];

describe('filtres exploratoires MTD et YTD', () => {
  it('n'invente pas de données pour les exercices sans opérations', () => {
    expect(filterDemoOperations(items, 'FY30', 'YTD', 12)).toEqual([]);
  });
  it('filtre un mois exact en MTD', () => {
    expect(filterDemoOperations(items, 'FY26', 'MTD', 5).map((op) => op.id)).toEqual([2]);
  });
  it('inclut seulement les mois antérieurs et le mois choisi en YTD', () => {
    expect(filterDemoOperations(items, 'FY26', 'YTD', 5).map((op) => op.id)).toEqual([1, 2]);
  });
  it('accepte les données fictives historiques sans date structurée comme nov FY26', () => {
    expect(filterDemoOperations(items, 'FY26', 'MTD', 11).map((op) => op.id)).toEqual([4]);
  });
});
