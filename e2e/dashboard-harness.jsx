/* Vite DEV-only visual harness. Synthetic data, no actual Excel names or secrets. */
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../src/styles/global.css';
import {DashboardOverview} from '../src/features/dashboard/DashboardOverview';
import {HistoricalExcelDashboard} from '../src/features/dashboard/HistoricalExcelDashboard';
const search=new URLSearchParams(location.search);
const source=search.get('source')||'hosted';
const blocked=source==='denied';
const loanRows=[
 {loan_ref:'P001-26',member_ref:'M001-26',principal_initial:'1000.00',
  source_loan_on:'2026-01-03',source_kind:'historical',currency_code:'EUR',
  source_status:'OUVERT',source_balance_control_cents:50000},
 {loan_ref:'P002-26',member_ref:'M002-26',principal_initial:'52.50',
  source_loan_on:'2026-03-01',source_kind:'historical',currency_code:'EUR',
  source_status:'SOLDÉ',source_balance_control_cents:0}
];
const repaymentRows=[
 {repayment_ref:'R001-26',loan_ref:'P001-26',member_ref:'M001-26',
  source_paid_on:'2026-01-20',principal_amount:'500.00',source_kind:'historical'},
 {repayment_ref:'R002-26',loan_ref:'P002-26',member_ref:'M002-26',
  source_paid_on:'2026-03-21',principal_amount:'52.63',source_kind:'historical'}
];
const issueRows=[{issue_code:'HIST-001',loan_ref:'P002-26',delta_cents:13,review_status:'PENDING'}];
const tables={
 ndjocka_historical_loans:loanRows,
 ndjocka_historical_repayments:repaymentRows,
 ndjocka_historical_import_issues:issueRows
};
const client={
 from(table) {
   return {
     select(_columns,options={}) {
       if (table==='ndjocka_members') return Promise.resolve({
         count:blocked?0:23,error:null,data:null
       });
       const list=blocked?[]:(tables[table]??[]);
       return {
         order(_field) {
           return {async range(start,end) {
             return {data:list.slice(start,end+1),count:list.length,error:null};
           }};
         }
       };
     }
   };
 }
};
const fakeOperations=[
 {id:1,date:'26 nov. 2026',type:'pret',amount:1000,label:'Prêt fictif',
  member:'Membre test',amountDisplay:'1 000 €',status:'Maquette',statusTone:'amber'}
];

function DemoPage() {
 const [navigation,setNavigation]=useState(null);
 return <main className="min-h-screen bg-[#F3E9D7] px-4 py-6">
   <div className="max-w-7xl mx-auto">
    {navigation && <div role="status">Navigation vers {navigation}</div>}
    {source==='local'
     ? <DashboardOverview operations={fakeOperations} onCreateLoan={()=>setNavigation('simulation locale')}
         onOpenModal={()=>setNavigation('modal locale')}/>
     : <HistoricalExcelDashboard supabaseClient={client}
         onOpenLoans={()=>setNavigation('prêts')}
         onOpenMembers={()=>setNavigation('membres')}/>}
   </div>
 </main>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><DemoPage/></React.StrictMode>);
