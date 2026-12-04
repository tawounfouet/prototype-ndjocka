/* Test-only Vite dev HTML entry; Vite production build has only index.html. */
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/global.css';
import { LoansWorkspace } from '../src/features/loans/LoansWorkspace';
import { SAMPLE_MEMBERS } from '../src/data/demoData';

const syntheticMembers = Array.from({length: 23}, (_, i) => ({
  member_ref: 'M'+String(i+1).padStart(3, '0')+'-26',
  first_name: 'Membre',
  last_name: 'Test-'+String(i+1).padStart(2, '0'),
  association_function: null
}));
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
                return { data: null, error: { code:'PGRST205', status:404,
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
        <LoansWorkspace members={SAMPLE_MEMBERS} onCreateLoan={()=>{}}
          onGoToDashboard={()=>{}} supabaseClient={syntheticClient} />
      </div>
    </main>
  </React.StrictMode>
);
