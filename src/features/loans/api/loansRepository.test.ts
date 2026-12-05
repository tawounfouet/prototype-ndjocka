import { describe, it, expect, vi } from 'vitest';
import {
  memberOption, listAdminMembers, listLoanSummaries, listRecetteMembers, listHistoricalRepayments, classifyLoanDataError
} from './loansRepository';

describe('adaptateurs de lecture seule', () => {
  it('mappe les identités sans inventer des informations', () => {
    expect(memberOption({
      member_ref: 'M001-26', first_name: null, last_name: null
    })).toMatchObject({
      memberRef: 'M001-26', displayName: 'Identité à compléter'
    });
  });
  it('lit le vrai member_ref sans données personnelles inutiles', async () => {
    const limit = vi.fn(async () => ({
      data: [{ member_ref: 'M001-26', first_name: 'Demo', last_name: 'Test' }],
      error: null
    }));
    const order = vi.fn(() => ({ limit }));
    const select = vi.fn(() => ({ order }));
    const from = vi.fn(() => ({ select }));
    const items = await listAdminMembers({ from });
    expect(items).toMatchObject([{ memberRef: 'M001-26' }]);
    expect(from).toHaveBeenCalledWith('ndjocka_members');
    expect(select).toHaveBeenCalledWith('member_ref,first_name,last_name,association_function');
    expect(limit).toHaveBeenCalledWith(500);
  });
  it('pagine les prêts uniquement depuis le backend', async () => {
    const range = vi.fn(async () => ({ data: [], count: 0, error: null }));
    const order = vi.fn(() => ({ range }));
    const select = vi.fn(() => ({ order }));
    const from = vi.fn(() => ({ select }));
    const result = await listLoanSummaries({ from }, { page: 2, pageSize: 12 });
    expect(result).toMatchObject({ items: [], total: 0, readOnly: true });
    expect(from).toHaveBeenCalledWith('ndjocka_historical_loans');
    expect(range).toHaveBeenCalledWith(24, 35);
    expect(select).toHaveBeenCalledWith(expect.stringContaining('principal_initial'), { count: 'exact' });
  });
  it('distingue la table absente du droit insuffisant et du réseau', () => {
    expect(classifyLoanDataError({ code: 'PGRST205' }).kind).toBe('schema_missing');
    expect(classifyLoanDataError({ code: '42501', status: 403 }).kind).toBe('permission_denied');
    expect(classifyLoanDataError(new TypeError('network')).kind).toBe('network_error');
    expect(classifyLoanDataError({ code: 'NOT_CONFIGURED' }).kind).toBe('not_configured');
  });
  it('ne transforme pas un refus serveur en tableau vide', async () => {
    const from = () => ({
      select: () => ({ order: () => ({
        range: async () => ({ data: null, error: { code: '42501', status: 403 } })
      }) })
    });
    await expect(listLoanSummaries({ from })).rejects.toMatchObject({ code: '42501' });
  });
  it('ne permet pas de pagination illimitée ni de client absent', async () => {
    await expect(listLoanSummaries(null)).rejects.toThrow();
    await expect(listLoanSummaries({}, { pageSize: 1000 })).rejects.toThrow();
  });
  it('lit les identités fictives depuis une table distincte sans modifier l annuaire', async () => {
    const limit = vi.fn(async () => ({
      data: [{member_ref: 'M001-99',display_name:'Test Alpha'}],error:null
    }));
    const order = vi.fn(() => ({limit}));
    const select = vi.fn(() => ({order}));
    const from = vi.fn(() => ({select}));
    const result = await listRecetteMembers({from});
    expect(from).toHaveBeenCalledWith('ndjocka_recette_members');
    expect(select).toHaveBeenCalledWith('member_ref,display_name');
    expect(result).toEqual([{
      memberRef:'M001-99', displayName:'Test Alpha',
      associationFunction:'Recette fictive',isSynthetic:true
    }]);
  });
  it('lit les remboursements Excel, limités au prêt source et en lecture seule', async () => {
    const limit = vi.fn(async () => ({
      data: [{repayment_ref:'R001-26', loan_ref:'P002-26', principal_amount:'52.63'}],
      error: null
    }));
    const order = vi.fn(() => ({limit}));
    const eq = vi.fn(() => ({order}));
    const select = vi.fn(() => ({eq}));
    const from = vi.fn(() => ({select}));
    const rows = await listHistoricalRepayments({from}, 'P002-26');
    expect(from).toHaveBeenCalledWith('ndjocka_historical_repayments');
    expect(eq).toHaveBeenCalledWith('loan_ref','P002-26');
    expect(rows).toHaveLength(1);
    expect(await listHistoricalRepayments({from}, 'TEST-LOAN-001')).toEqual([]);
    expect(from).toHaveBeenCalledTimes(1);
  });

});
