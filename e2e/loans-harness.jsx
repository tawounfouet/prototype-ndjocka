/* Test-only Vite dev HTML entry; Vite production build has only index.html. */
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/global.css';
import { LoansWorkspace } from '../src/features/loans/LoansWorkspace';

const syntheticMembers = Array.from({length: 23}, (_, i) => ({
  member_ref: 'M'+String(i+1).padStart(3, '0')+'-26',
  first_name: 'Membre',
  last_name: 'Test-'+String(i+1).padStart(2, '0'),
  association_function: null
}));
const loanFixtures = [
  { id: '00000000-0000-4000-8000-000000000001', loan_ref: 'TEST-LOAN-001',
    member_ref: 'M001-26', principal_initial: '1000.00', currency_code: 'EUR',
    status: 'approved_not_disbursed', granted_on: null, due_on: null, source_kind: 'fixture' },
  { id: '00000000-0000-4000-8000-000000000002', loan_ref: 'TEST-LOAN-002',
    member_ref: 'M002-26', principal_initial: '500.00', currency_code: 'EUR',
    status: 'approved_not_disbursed', granted_on: null, due_on: null, source_kind: 'fixture' }
];
const fixture = new URLSearchParams(window.location.search).get('fixture');
const exposeLoans = Boolean(fixture?.startsWith('loans'));
const fixtureLoans = loanFixtures.map((loan, index) => {
  if (fixture === 'loans-history') return {
    ...loan,
    loan_ref: index === 0 ? 'P002-26' : 'P003-26',
    member_ref: index === 0 ? 'M019-26' : 'M002-26',
    principal_initial: index === 0 ? '52.50' : '3000.00',
    status: 'source_only',
    source_kind: 'historical',
    source_ref: index === 0 ? 'P002-26' : 'P003-26',
    source_status: index === 0 ? 'SOLDÉ' : 'OUVERT',
    source_loan_on: '2026-01-01',
    source_repaid_control_cents: index === 0 ? 5263 : 300000,
    source_balance_control_cents: 0
  };
  if (fixture === 'loans-hosted') return {
    ...loan,
    member_ref: 'M' + String(index + 1).padStart(3, '0') + '-99',
    source_kind: 'app',
    source_status: 'SYNTHETIC_RECETTE'
  };
  if (index !== 0) return loan;
  if (fixture === 'loans-rate') return { ...loan, monthly_rate_fraction: '0.05' };
  if (fixture === 'loans-settled') return { ...loan, status: 'settled' };
  if (fixture === 'loans-orphan') return { ...loan, member_ref: 'UNLISTED-26' };
  if (fixture === 'loans-dates') return {
    ...loan, granted_on: '2026-12-01',
    disbursed_on: '2026-12-03', due_on: '2027-01-03',
    created_at: '2026-11-30T09:00:00Z'
  };
  if (fixture === 'loans-invalid') return {
    ...loan, principal_initial: 'oops', currency_code: 'EUR'
  };
  return loan;
});

const syntheticClient = {
  from(table) {
    if (table === 'ndjocka_historical_repayments') {
      return {select() {
        return {eq() {
          return {order() {
            return {async limit() {
              return {data: fixture === 'loans-history' ? [{
                repayment_ref:'R001-26',loan_ref:'P002-26',source_paid_on:'2026-03-01',
                principal_amount:'52.63',source_control:'OK',source_kind:'historical'
              }] : [],error:null};
            }};
          }};
        }};
      }};
    }
    return {
      select() {
        return {
          order() {
            return {
              async limit() {
                if (table === 'ndjocka_recette_members') {
                  return { data: [
                    {member_ref:'M001-99',display_name:'Test Alpha'},
                    {member_ref:'M002-99',display_name:'Test Beta'},
                    {member_ref:'M003-99',display_name:'Test Gamma'}
                  ], error:null };
                }
                if (table !== 'ndjocka_members') throw new Error('Bad table');
                return { data: syntheticMembers, error: null };
              },
              async range() {
                if (table !== 'ndjocka_historical_loans') throw new Error('Bad table');
                return exposeLoans
                  ? { data: fixtureLoans, error: null, count: fixtureLoans.length }
                  : { data: null, error: { code:'PGRST205', status:404,
                      message:'test: table intentionally absent' }, count:null };
              }
            };
          }
        };
      }
    };
  }
};
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <main className="min-h-screen bg-[#F3E9D7] px-3 py-6 sm:px-7">
      <div className="max-w-6xl mx-auto">
        <LoansWorkspace onGoToDashboard={()=>{}} supabaseClient={syntheticClient} />
      </div>
    </main>
  </React.StrictMode>
);
