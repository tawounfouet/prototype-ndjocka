import {describe,it,expect,vi} from 'vitest';
import {fetchAllSourceRows,fetchDashboardSource} from './dashboardRepository';

function fakeBackend(tables) {
  const calls=[];
  const from=vi.fn(table=>({
    select:(cols,options)=>{
      if(table==='ndjocka_members') return Promise.resolve({
        count:tables.ndjocka_members?.length??0,data:null,error:null
      });
      return {
        order:(key)=>({
          range:async(from,to)=>{
            calls.push({table,key,from,to});
            const rows=tables[table]??[];
            return {data:rows.slice(from,to+1),count:rows.length,error:null};
          }
        })
      };
    }
  }));
  return {from,calls};
}
describe('requêtes Supabase read-only du dashboard',()=>{
  it('récupère toutes les pages quand il y a plus de 50 prêts sans somme tronquée',async()=>{
    const loans=Array.from({length:121},(_,i)=>({loan_ref:'P'+String(i+1).padStart(3,'0')+'-26'}));
    const fake=fakeBackend({ndjocka_historical_loans:loans});
    const rows=await fetchAllSourceRows(fake,'ndjocka_historical_loans','loan_ref','loan_ref');
    expect(rows).toHaveLength(121);
    expect(fake.calls.map(x=>[x.from,x.to])).toEqual([[0,49],[50,99],[100,149]]);
    expect(fake.from).toHaveBeenCalledTimes(3);
  });
  it('reconnait les tables historiques et le véritable total de membres sans aucune écriture',async()=>{
    const fake=fakeBackend({
      ndjocka_members:[{member_ref:'M001-26'}],
      ndjocka_historical_loans:[{loan_ref:'P001-26'}],
      ndjocka_historical_repayments:[{repayment_ref:'R001-26'}],
      ndjocka_historical_import_issues:[{issue_code:'HIST-001'}]
    });
    const data=await fetchDashboardSource(fake);
    expect(data.memberCount).toBe(1);
    expect(data.loans).toHaveLength(1);
    expect(data.repayments).toHaveLength(1);
    expect(data.issues).toHaveLength(1);
    expect(fake.from.mock.calls.map(x=>x[0])).not.toContain('ndjocka_loans');
    expect(fake.from.mock.calls.map(x=>x[0])).not.toContain('ndjocka_recette_members');
  });
  it('n utilise pas de chiffres fictifs en cas de refus, lot instable ou ligne répétée',async()=>{
    await expect(fetchDashboardSource(fakeBackend({
      ndjocka_members:[],ndjocka_historical_loans:[{loan_ref:'P001-26'}]
    }))).rejects.toThrow(/autorisation/);
    await expect(fetchAllSourceRows(fakeBackend({
      ndjocka_historical_loans:[{loan_ref:'P001-26'},{loan_ref:'P001-26'}]
    }),'ndjocka_historical_loans','loan_ref','loan_ref')).rejects.toThrow(/répétées/);
    const bad={from:()=>({select:()=>({order:()=>({range:async()=>({
      data:[],count:51,error:null})})})})};
    await expect(fetchAllSourceRows(bad,'ndjocka_historical_loans','loan_ref','loan_ref'))
      .rejects.toThrow(/incomplète/);
  });
  it('refuse un décompte inconnu ou excessif',async()=>{
    const huge={from:()=>({select:()=>({order:()=>({range:async()=>({
      data:[],count:5001,error:null})})})})};
    await expect(fetchAllSourceRows(huge,'ndjocka_historical_loans','loan_ref','loan_ref'))
      .rejects.toThrow(/excessif/);
  });
});
