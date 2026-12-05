import {describe,it,expect} from 'vitest';
import {euroCents,rawCents,money,sourceMonth,getSourceYears,buildDashboardMetrics} from './dashboardMetrics';
import {mapSourceDashboard} from '../data/dashboardSourceAdapter';

const src = {
  memberCount:23,
  loans:[
    {loan_ref:'P001-26',member_ref:'M001-26',principal_initial:'1000.00',currency_code:'EUR',
      source_loan_on:'2026-01-03',source_kind:'historical',source_status:'OUVERT',source_balance_control_cents:50000},
    {loan_ref:'P002-26',member_ref:'M002-26',principal_initial:'52.50',currency_code:'EUR',
      source_loan_on:'2026-03-01',source_kind:'historical',source_status:'SOLDÉ',source_balance_control_cents:0}
  ],
  repayments:[
    {repayment_ref:'R001-26',loan_ref:'P001-26',member_ref:'M001-26',
      source_paid_on:'2026-01-20',principal_amount:'500.00',source_kind:'historical'},
    {repayment_ref:'R002-26',loan_ref:'P002-26',member_ref:'M002-26',
      source_paid_on:'2026-03-21',principal_amount:'52.63',source_kind:'historical'}
  ],
  issues:[{issue_code:'HIST-001',loan_ref:'P002-26',delta_cents:13,review_status:'PENDING'}]
};
describe('metrics Excel en centimes et non certifiées',()=>{
  it('refuse les décimales silencieuses et les dates impossibles',()=>{
    expect(euroCents('1 000,00')).toBeNull();
    expect(euroCents('52.63')).toBe(5263);
    expect(euroCents('52.631')).toBeNull();
    expect(rawCents(13)).toBe(13);
    expect(rawCents(-13)).toBeNull();
    expect(money(13)).toMatch(/0,13/);
    expect(sourceMonth('2026-02-29')).toBeNull();
    expect(sourceMonth('2026-03-15')).toEqual({year:2026,month:3});
    expect(getSourceYears(src)).toEqual([2026]);
  });
  it('reconcilie le jeu source complet sans certifier un solde',()=>{
    const s=buildDashboardMetrics(src,{year:2026,mode:'all',month:0});
    expect(s.counts).toEqual({members:23,loans:2,repayments:2,initial:105250,
      repaid:55263,open:1,settled:1,displayedBalance:50000});
    expect(s.distribution.map(x=>x.percent)).toEqual([50,50]);
    expect(s.anomalies).toMatchObject([{code:'HIST-001',loanRef:'P002-26',
      status:'PENDING',deltaCents:13}]);
    expect(s.recentOperations[0].id).toBe('R002-26');
    const view=mapSourceDashboard(src,{year:2026,mode:'all',month:0});
    expect(view.kpis).toHaveLength(8);
    expect(view.kpis.at(-1).value).toMatch(/500,00/);
    expect(view.kpis[0].label).toBe('Membres enregistrés');
  });
  it('filtre les flux mensuels mais jamais les soldes/statuts actuels comme historiques',()=>{
    const m=mapSourceDashboard(src,{year:2026,mode:'month',month:3});
    expect(m.counts.loans).toBe(1);
    expect(m.counts.repayments).toBe(1);
    expect(m.counts.initial).toBe(5250);
    expect(m.counts.repaid).toBe(5263);
    expect(m.counts.members).toBe(23); // global reference, not a March membership snapshot
    expect(m.counts.open).toBeNull();
    expect(m.counts.displayedBalance).toBeNull();
    expect(m.kpis[7].value).toContain('Non calculable');
    expect(m.distribution).toEqual([]);
    expect(m.recentOperations.map(x=>x.id)).toEqual(['R002-26']);
    const ytd=buildDashboardMetrics(src,{year:2026,mode:'ytd',month:1});
    expect(ytd.counts.loans).toBe(1);
    expect(ytd.counts.repayments).toBe(1);
    expect(ytd.counts.repaid).toBe(50000);
  });
  it('n invente pas de chiffres pour années vides ou références orphelines',()=>{
    const empty=buildDashboardMetrics(src,{year:2025,mode:'all',month:0});
    expect(empty.counts.loans).toBe(0);
    expect(empty.counts.initial).toBe(0);
    const bad={...src,repayments:[{...src.repayments[0],loan_ref:'P999-26'}]};
    expect(()=>buildDashboardMetrics(bad,{year:2026})).toThrow(/références/);
  });
  it('échoue fermé lorsque les contrôles financiers ou les autorisations sont incohérents',()=>{
    const invalid={...src,loans:[{...src.loans[0],principal_initial:'not-a-number'},src.loans[1]]};
    expect(()=>buildDashboardMetrics(invalid,{year:2026})).toThrow(/Montant source/);
    expect(()=>buildDashboardMetrics({...src,memberCount:0},{year:2026})).toThrow(/membres/);
    expect(()=>buildDashboardMetrics(src,{year:2026,mode:'ytd',month:0})).toThrow(/Période/);
  });
});
