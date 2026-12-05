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
const exposeLoans = new URLSearchParams(window.location.search).get('fixture') === 'loans';

const syntheticClient = {
  from(table) {
    return {
      select() {
        return {
          order() {
            return {
              async limit() {
                if (table !== 'ndjocka_members') throw new Error('Bad table');
                return { data: syntheticMembers, error: null };
              },
              async range() {
                if (table !== 'ndjocka_loans') throw new Error('Bad table');
                return exposeLoans
                  ? { data: loanFixtures, error: null, count: loanFixtures.length }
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
