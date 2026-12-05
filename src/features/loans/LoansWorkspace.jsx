import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, BookUser, Calculator, ChevronLeft, ChevronRight, Coins, Database, Eye, LockKeyhole, Plus, RefreshCcw, Search, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoansModule } from './LoansModule';
import { LoanEligibilityReview, createEmptyLoanReview } from './components/LoanEligibilityReview';
import { classifyLoanDataError, listAdminMembers, listLoanSummaries } from './api/loansRepository';
import { buildReferenceProjection, formatCents, parseEuroCents, parsePercentBasisPoints, validIsoDate } from './domain/referenceProjection';

const PANEL = 'bg-[#FDFBF6] rounded-2xl border border-[#E4D3B2] shadow-sm p-4 sm:p-6';
const INPUT = 'w-full rounded-xl border border-[#D7C39F] bg-white px-3 py-2.5 text-sm text-[#281C0C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78833]';
const CTA = 'rounded-xl bg-gradient-to-r from-[#E5BB63] to-[#C38C24] text-[#261805] px-4 py-2.5 text-sm font-bold disabled:opacity-45 disabled:cursor-not-allowed';
const SECONDARY = 'rounded-xl border border-[#D7C39F] bg-[#F7F0E2] text-[#5D4220] px-4 py-2.5 text-sm font-semibold hover:bg-[#F1E3C9] disabled:opacity-50';

function ReadMessage({ kind, message, retry }) {
  const title = kind === 'schema_missing' ? 'Module Prêts non activé'
    : kind === 'permission_denied' ? 'Accès non autorisé'
    : kind === 'not_configured' ? 'Configuration Supabase absente'
    : kind === 'network_error' ? 'Connexion indisponible'
    : 'Lecture des données indisponible';
  return (
    <div role="alert" className={PANEL + ' flex items-start gap-3'}>
      <AlertCircle className="shrink-0 w-5 h-5 mt-0.5 text-[#A87122]" />
      <div className="min-w-0 flex-1">
        <h3 className="font-serif font-bold text-[#2D2112]">{title}</h3>
        <p className="mt-1 text-sm text-[#796345]">{message}</p>
        {kind === 'schema_missing' && (
          <p className="mt-2 text-xs text-[#876C49]">
            Les prêts historiques n'ont pas encore été certifiés ni importés.
            Le schéma SQL 30 reste volontairement verrouillé.
          </p>
        )}
        {retry && <button type="button" onClick={retry} className={SECONDARY + ' mt-3'}>Réessayer</button>}
      </div>
    </div>
  );
}

function formatUnknown(value) {
  return value == null || value === '' ? 'À confirmer' : String(value);
}

function RealLoanList({ members, loading, data, error, onRetry, onNew, page, onPageChange }) {
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const items = data?.items ?? [];
  const selected = items.find((loan) => loan.id === selectedLoanId) ?? null;
  const byRef = new Map(members.map((member) => [member.memberRef, member.displayName]));
  const total = data?.total ?? null;
  return (
    <div className="space-y-4">
      <section className={PANEL}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#2A2014]">Prêts réels</h2>
            <p className="text-sm text-[#77664D] mt-1">Données Supabase, consultation uniquement. Aucun prêt fictif.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={SECONDARY} onClick={onRetry}>
              <RefreshCcw className="w-4 h-4 inline mr-1" /> Actualiser
            </button>
            <button type="button" className={CTA} onClick={onNew}>
              <Plus className="w-4 h-4 inline mr-1" /> Nouveau dossier
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <div className={PANEL} role="status">Chargement sécurisé des prêts...</div>
      ) : error ? (
        <ReadMessage kind={error.kind} message={error.message} retry={onRetry}/>
      ) : items.length === 0 ? (
        <div className={PANEL + ' text-center py-10'} role="status">
          <Database className="w-9 h-9 mx-auto text-[#B18A4C]" />
          <h3 className="font-serif text-lg font-bold mt-3">Aucun prêt publié</h3>
          <p className="text-sm text-[#77664D] mt-2">Aucun historique financier n'est encore disponible dans ce référentiel.</p>
        </div>
      ) : (
        <section className={PANEL}>
          <div className="space-y-2" role="list" aria-label="Prêts Supabase">
            {items.map((loan) => (
              <div role="listitem" key={loan.id} className="rounded-xl border border-[#EBDEC5] bg-[#FBF7EF] p-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-[#2E2112]">{loan.loan_ref || loan.source_ref || 'Référence non attribuée'}</p>
                  <p className="text-xs text-[#79684E] mt-1">
                    {byRef.get(loan.member_ref) || 'Membre'} - {loan.member_ref} - {formatUnknown(loan.status)}
                  </p>
                  <p className="text-sm font-bold text-[#7D5718] mt-1">
                    Capital initial : {loan.currency_code === 'EUR'
                      ? new Intl.NumberFormat('fr-FR', {style:'currency',currency:'EUR'}).format(Number(loan.principal_initial))
                      : formatUnknown(loan.principal_initial) + ' ' + formatUnknown(loan.currency_code)}
                  </p>
                </div>
                <button type="button" className={SECONDARY} onClick={() => setSelectedLoanId(loan.id)}>
                  <Eye className="w-4 h-4 inline mr-1"/> Détail
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#77664D]">
              Page {page + 1}{total === null ? '' : ' - ' + total + ' prêt(s)'}
            </p>
            <div className="flex gap-2">
              <button type="button" className={SECONDARY} onClick={() => {setSelectedLoanId(null); onPageChange(page - 1);}} disabled={page === 0}>
                <ChevronLeft className="w-4 h-4 inline"/> Précédent
              </button>
              <button type="button" className={SECONDARY} onClick={() => {setSelectedLoanId(null); onPageChange(page + 1);}}
                disabled={total !== null ? (page + 1) * 12 >= total : items.length < 12}>
                Suivant <ChevronRight className="w-4 h-4 inline"/>
              </button>
            </div>
          </div>
          {selected && (
            <div role="region" aria-label="Détail du prêt" className="mt-4 rounded-xl border border-[#D9BF8E] bg-[#F6EEDC] p-4 space-y-2">
              <h3 className="font-serif text-lg font-bold">Détail du prêt {selected.loan_ref || selected.source_ref}</h3>
              <p className="text-sm">Membre : {selected.member_ref}</p>
              <p className="text-sm">Date d'octroi : {formatUnknown(selected.granted_on)}</p>
              <p className="text-sm">Date de décaissement : {formatUnknown(selected.disbursed_on)}</p>
              <p className="text-sm">Échéance : {formatUnknown(selected.due_on)}</p>
              {selected.source_ref === 'P002-26' && (
                <p className="text-sm text-[#9A421F] font-semibold">
                  HIST-001 : écart de 0,13 € à rapprocher. Solde non certifié.
                </p>
              )}
              <p className="text-xs text-[#7C6648]">
                Solde remboursé, intérêt encaissé et garanties ne sont pas certifiés dans cette vue.
              </p>
              <button className={SECONDARY} type="button" onClick={() => setSelectedLoanId(null)}>Fermer le détail</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function RealLoanWizard({ members, loading, error, retry, onBack }) {
  const [step, setStep] = useState(1);
  const [search, setSearch] = useState('');
  const [memberRef, setMemberRef] = useState(null);
  const [amount, setAmount] = useState('');
  const [rate, setRate] = useState('5');
  const [date, setDate] = useState('');
  const [horizon, setHorizon] = useState(12);
  const [repaymentAmount, setRepaymentAmount] = useState('');
  const [repaymentMonth, setRepaymentMonth] = useState(1);
  const [review, setReview] = useState(createEmptyLoanReview);
  const selectMemberForDraft = (nextMemberRef) => {
    if (memberRef === nextMemberRef) return;
    setMemberRef(nextMemberRef);
    setReview(createEmptyLoanReview());
    setAmount('');
    setRate('5');
    setDate('');
    setHorizon(12);
    setRepaymentAmount('');
    setRepaymentMonth(1);
  };
  const member = members.find((m) => m.memberRef === memberRef) || null;
  const candidates = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fr-FR');
    return members.filter((m) => !query ||
      [m.memberRef, m.displayName, m.associationFunction].some((value) =>
        String(value || '').toLocaleLowerCase('fr-FR').includes(query)));
  }, [members, search]);

  const principalCents = parseEuroCents(amount);
  const rateBps = parsePercentBasisPoints(rate);
  const paymentCents = repaymentAmount.trim() ? parseEuroCents(repaymentAmount) : 0;
  let simulation = null;
  let simulationError = '';
  if (principalCents !== null && principalCents > 0 && rateBps !== null &&
      paymentCents !== null) {
    try {
      simulation = buildReferenceProjection(principalCents, rateBps, horizon,
        paymentCents > 0 ? [{ month: repaymentMonth, amountCents: paymentCents }] : []);
    } catch (error) {
      simulationError = error instanceof Error ? error.message : 'Simulation invalide';
    }
  }
  const formValid = Boolean(member) && principalCents !== null && principalCents > 0 &&
    rateBps !== null && validIsoDate(date) && paymentCents !== null &&
    !simulationError && simulation !== null;
  return (
    <div className="space-y-4" aria-label="Assistant de demande de prêt">
      <section className={PANEL}>
        <button type="button" onClick={onBack} className="text-xs font-semibold text-[#825B1F]">
          <ArrowLeft className="inline w-4 h-4 mr-1"/> Retour à la liste
        </button>
        <h2 className="font-serif text-xl font-bold text-[#2A2014] mt-3">Préparer un dossier de prêt</h2>
        <p className="text-sm text-[#79664A] mt-2">Simulation uniquement - aucune demande n'est enregistrée.</p>
        <div className="grid grid-cols-3 gap-2 mt-4" aria-label="Étapes de préparation">
          {['1. Membre','2. Détails','3. Récapitulatif'].map((label, index) => (
            <div key={label} aria-current={step === index + 1 ? 'step' : undefined}
              className={'text-center rounded-lg border px-1 py-2 text-xs font-semibold ' +
                (step === index + 1 ? 'bg-[#E8C06E] border-[#B8862C] text-[#291D0A]' : 'bg-[#F6EEDC] border-[#E8D8B8] text-[#816A49]')}>
              {label}
            </div>
          ))}
        </div>
      </section>

      {step === 1 && <section className={PANEL}>
        <h3 className="font-serif text-lg font-bold">Étape 1 - Sélection du membre</h3>
        <p className="mt-1 text-xs text-[#725D3F]">Recherche dans l'annuaire Supabase réel. Aucun membre présélectionné.</p>
        <label className="block mt-4">
          <span className="block text-xs font-semibold mb-1">Rechercher un membre (nom ou référence)</span>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-[#987B49]"/>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Exemple : M001-26" className={INPUT + ' pl-9'}/>
          </div>
        </label>
        {loading && <p role="status" className="text-sm mt-4">Chargement de l'annuaire...</p>}
        {error && <div className="mt-4"><ReadMessage kind={error.kind} message={error.message} retry={retry}/></div>}
        {!loading && !error && <>
          <p className="text-xs text-[#7C684D] mt-3">{candidates.length} résultat(s) sur {members.length} fiches</p>
          <div role="group" aria-label="Sélectionner un membre" className="mt-3 max-h-[360px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
            {candidates.map((candidate) => (
              <button type="button" key={candidate.memberRef}
                aria-pressed={candidate.memberRef === memberRef}
                onClick={() => selectMemberForDraft(candidate.memberRef)}
                className={'rounded-xl border px-4 py-3 text-left hover:bg-[#F4E6C7] focus-visible:ring-2 focus-visible:ring-[#C3933C] ' +
                  (candidate.memberRef === memberRef ? 'border-[#B8862C] bg-[#F4DFAD]' : 'border-[#E6D7BC] bg-[#FAF6EE]')}>
                <span className="block text-sm font-bold">{candidate.displayName}</span>
                <span className="block mt-1 text-xs text-[#846D4B]">N° {candidate.memberRef}</span>
                {candidate.associationFunction && <span className="block mt-1 text-xs text-[#796247]">{candidate.associationFunction}</span>}
              </button>
            ))}
          </div>
          {candidates.length === 0 && <p role="status" className="text-sm mt-4">Aucun membre trouvé.</p>}
        </>}
        <div className="mt-5 flex justify-end">
          <button type="button" disabled={!member} className={CTA} onClick={() => setStep(2)}>
            Suivant <ArrowRight className="w-4 h-4 inline ml-1"/>
          </button>
        </div>
      </section>}

      {step === 2 && <section className={PANEL}>
        <h3 className="font-serif text-lg font-bold">Étape 2 - Détails et simulation</h3>
        <p className="text-xs mt-1 text-[#796247]">Membre : {member?.displayName || 'Non sélectionné'} - {memberRef}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <label><span className="block text-xs font-semibold mb-1">Capital envisagé (€)</span>
            <input className={INPUT} type="text" inputMode="decimal" value={amount} onChange={(e)=>setAmount(e.target.value)}
              placeholder="Exemple : 1000,00" aria-invalid={amount.trim() !== '' && (principalCents === null || principalCents <= 0)}/></label>
          <label><span className="block text-xs font-semibold mb-1">Taux mensuel hypothétique (%)</span>
            <input className={INPUT} type="text" inputMode="decimal" value={rate} onChange={(e)=>setRate(e.target.value)}
              aria-invalid={rateBps === null}/></label>
          <label><span className="block text-xs font-semibold mb-1">Date envisagée</span>
            <input className={INPUT} type="date" value={date} onChange={(e)=>setDate(e.target.value)}
              aria-invalid={date !== '' && !validIsoDate(date)}/></label>
          <label><span className="block text-xs font-semibold mb-1">Horizon de projection (mois)</span>
            <select className={INPUT} value={horizon} onChange={(e)=>{setHorizon(Number(e.target.value));setRepaymentMonth(1);}}>
              {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{i+1} mois</option>)}
            </select></label>
          <label><span className="block text-xs font-semibold mb-1">Remboursement hypothétique (€)</span>
            <input className={INPUT} type="text" inputMode="decimal" value={repaymentAmount}
              onChange={(e)=>setRepaymentAmount(e.target.value)} placeholder="Facultatif - aucun paiement réel"
              aria-invalid={paymentCents === null}/></label>
          <label><span className="block text-xs font-semibold mb-1">Mois du remboursement simulé</span>
            <select className={INPUT} value={repaymentMonth} disabled={!repaymentAmount.trim()}
              onChange={(e)=>setRepaymentMonth(Number(e.target.value))}>
              {Array.from({length:horizon}, (_, i)=><option key={i+1} value={i+1}>Mois {i+1}</option>)}
            </select></label>
        </div>
        <p className="text-xs mt-4 text-[#886D48]">
          Le taux de 5 % et l'arrondi au centime reproduisent une hypothèse du classeur, non une règle contractuelle approuvée.
          Les 12 mois désignent uniquement l'horizon d'affichage.
        </p>
        <div className="mt-5">
          <LoanEligibilityReview review={review}
            onChange={(key, value) => setReview((previous) => ({...previous, [key]: value}))}/>
        </div>
        {simulationError && <p role="alert" className="mt-3 text-sm text-[#A23522]">{simulationError}</p>}
        {(principalCents === null && amount.trim() !== '') && <p role="alert" className="mt-2 text-xs text-[#A23522]">Montant invalide : utilisez au maximum deux décimales.</p>}
        <div className="mt-5 flex flex-wrap justify-between gap-2">
          <button type="button" className={SECONDARY} onClick={()=>setStep(1)}>Précédent</button>
          <button type="button" className={CTA} disabled={!formValid} onClick={()=>setStep(3)}>Voir le récapitulatif <ArrowRight className="w-4 h-4 inline ml-1"/></button>
        </div>
      </section>}

      {step === 3 && <section className={PANEL}>
        <h3 className="font-serif text-lg font-bold">Étape 3 - Récapitulatif indicatif</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {[['Membre',member?.displayName || 'Non sélectionné'],['Référence',memberRef || ''],
            ['Capital envisagé',principalCents !== null ? formatCents(principalCents) : 'Invalide'],
            ['Taux mensuel hypothétique',rate + ' %'],['Date envisagée',date],
            ['Horizon de projection',horizon+' mois']].map(([label, value])=>(
            <div key={label} className="rounded-xl bg-[#F6EEDD] border border-[#E9DBBF] p-3">
              <p className="text-xs text-[#79664B]">{label}</p><p className="font-bold text-sm mt-1">{value}</p>
            </div>
          ))}
        </div>
        {simulation && <>
          <section aria-label="Synthèse financière indicative"
            className="mt-5 rounded-2xl bg-[#F3E2C3] border border-[#DFC28A] p-4 sm:p-5">
            <h4 className="font-serif font-bold text-[#3A2915]">Synthèse financière indicative</h4>
            <p className="text-xs text-[#7C6037] mt-1">
              Projection de capital et d'intérêts calculés - aucun encaissement réel.
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
              {[
                ['Capital initial',formatCents(principalCents)],
                ['Principal remboursé (simulation)',formatCents(simulation.reduce((sum, row) => sum + row.principalRepaidCents, 0))],
                ['Capital restant en fin d’horizon',formatCents(simulation[simulation.length - 1].principalAfterCents)],
                ['Intérêts théoriques cumulés',formatCents(simulation[simulation.length - 1].accumulatedInterestCents)]
              ].map(([label, amount]) => (
                <div key={label} className="rounded-xl border border-[#E6D0A7] bg-[#FFFBF4] p-3">
                  <p className="text-xs text-[#7A6040]">{label}</p>
                  <p className="text-base sm:text-lg font-bold tabular-nums text-[#3B2911] mt-1">{amount}</p>
                </div>
              ))}
            </div>
          </section>
          <div className="mt-5 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#A77A2D]"/>
            <h4 className="font-bold text-sm">Projection comparative non contractuelle</h4>
          </div>
          <div className="overflow-x-auto mt-3 rounded-xl border border-[#E6D7B9]">
            <table className="w-full min-w-[510px] text-sm text-left">
              <thead className="bg-[#F0E1C5] text-[#5A4527]"><tr>
                <th scope="col" className="p-3">Mois</th><th scope="col" className="p-3">Capital restant</th>
                <th scope="col" className="p-3">Principal remboursé</th><th scope="col" className="p-3">Intérêt indicatif</th>
              </tr></thead>
              <tbody className="divide-y divide-[#EEE4D1]">
                {simulation.map((row)=><tr key={row.month}>
                  <td className="p-3">{row.month}</td>
                  <td className="p-3 whitespace-nowrap">{formatCents(row.principalAfterCents)}</td>
                  <td className="p-3 whitespace-nowrap">{formatCents(row.principalRepaidCents)}</td>
                  <td className="p-3 whitespace-nowrap">{formatCents(row.interestCents)}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          <div className="text-sm mt-3"><strong>Intérêts théoriques cumulés : </strong>
            {formatCents(simulation[simulation.length - 1].accumulatedInterestCents)}
          </div>
        </>}
        <div className="mt-5"><LoanEligibilityReview review={review} compact/></div>
        <div className="rounded-xl bg-[#FFF1D8] border border-[#E4CB96] p-4 mt-5 flex gap-3">
          <LockKeyhole className="w-5 h-5 text-[#8F6120] shrink-0"/>
          <p className="text-sm text-[#785423]">
            Aucun prêt ni remboursement ne sera enregistré. L'éligibilité, les garanties, la validation
            du prêt, le décaissement et les intérêts doivent encore être approuvés par le commanditaire.
          </p>
        </div>
        <div className="flex flex-wrap justify-between gap-2 mt-5">
          <button type="button" className={SECONDARY} onClick={()=>setStep(2)}>Modifier la simulation</button>
          <button type="button" disabled className={CTA} title="Décisions LOAN-DEC en attente">Enregistrer un prêt réel - indisponible</button>
        </div>
      </section>}
    </div>
  );
}

/**
 * Production-safe adapter to the existing prototype:
 * Real data never mixes with the three loans from LoansModule.
 */
export function LoansWorkspace({ members: demoMembers, onCreateLoan, onGoToDashboard, startCreateKey = 0, supabaseClient = supabase }) {
  const [mode, setMode] = useState('real');
  const [section, setSection] = useState('list');
  const [members, setMembers] = useState([]);
  const [memberError, setMemberError] = useState(null);
  const [membersLoading, setMembersLoading] = useState(false);
  const [loans, setLoans] = useState(null);
  const [loanError, setLoanError] = useState(null);
  const [loansLoading, setLoansLoading] = useState(false);
  const [refreshMembers, setRefreshMembers] = useState(0);
  const [refreshLoans, setRefreshLoans] = useState(0);
  const [page, setPage] = useState(0);
  const [wizardKey, setWizardKey] = useState(0);

  useEffect(() => {
    if (startCreateKey > 0) {
      setMode('real');
      setSection('create');
      setWizardKey((key)=>key+1);
    }
  }, [startCreateKey]);

  useEffect(() => {
    if (mode !== 'real') return;
    let active = true;
    setMembersLoading(true);
    setMemberError(null);
    listAdminMembers(supabaseClient).then(
      (items) => {if (active) setMembers(items);},
      (error) => {if (active) {setMembers([]);setMemberError(classifyLoanDataError(error));}}
    ).finally(() => {if (active) setMembersLoading(false);});
    return () => {active = false;};
  }, [mode, refreshMembers, supabaseClient]);

  useEffect(() => {
    if (mode !== 'real' || section !== 'list') return;
    let active = true;
    setLoansLoading(true);
    setLoanError(null);
    listLoanSummaries(supabaseClient, {page, pageSize:12}).then(
      (result) => {if (active) setLoans(result);},
      (error) => {if (active) {setLoans(null); setLoanError(classifyLoanDataError(error));}}
    ).finally(() => {if (active) setLoansLoading(false);});
    return () => {active = false;};
  }, [mode, section, page, refreshLoans, supabaseClient]);

  const changeMode = (next) => {
    setMode(next);
    setSection('list');
    setPage(0);
    setLoans(null);
    setMemberError(null);
    setLoanError(null);
    setWizardKey((k)=>k+1);
  };
  const openNew = () => {setWizardKey((k)=>k+1);setSection('create');};
  return (
    <div className="w-full min-w-0 space-y-4 text-[#291F12]">
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#98722B]">LES AMIS DU NDJOCKA</p>
          <h1 className="font-serif font-bold text-2xl mt-1">Gestion des prêts</h1>
          <p className="text-sm text-[#766044] mt-1">Des parcours de consultation et de simulation clairement séparés.</p>
        </div>
        <button type="button" className={SECONDARY} onClick={onGoToDashboard}><ArrowLeft className="w-4 h-4 inline mr-1"/> Tableau de bord</button>
      </section>
      <section className={PANEL}>
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div role="group" aria-label="Mode du module Prêts" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={mode==='real'} onClick={()=>changeMode('real')}
              className={mode==='real'?CTA:SECONDARY}>
              <ShieldCheck className="w-4 h-4 inline mr-1"/> Annuaire réel - lecture seule
            </button>
            <button type="button" aria-pressed={mode==='demo'} onClick={()=>changeMode('demo')}
              className={mode==='demo'?CTA:SECONDARY}>
              <Coins className="w-4 h-4 inline mr-1"/> Maquette fictive
            </button>
          </div>
          <span className={'text-xs rounded-lg px-3 py-2 border font-semibold ' +
            (mode==='real'?'text-[#725015] border-[#DFC28A] bg-[#FFF2D6]':'text-[#8D4F1F] border-[#E9C0A2] bg-[#FFF0E5]')}>
            {mode==='real'?'Lecture seule - aucune opération financière':'Données fictives non persistées'}
          </span>
        </div>
      </section>
      {mode==='demo' ? (
        <section aria-label="Maquette fictive des prêts">
          <div className="rounded-xl border border-[#E4BB96] bg-[#FFF0DE] p-3 mb-4 text-sm text-[#88501E]">
            <AlertCircle className="w-4 h-4 inline mr-1"/> Les membres M-001 et prêts P-001 sont fictifs.
            Toute action reste une simulation locale, jamais une écriture Supabase.
          </div>
          <LoansModule members={demoMembers} onCreateLoan={onCreateLoan}
            onGoToDashboard={onGoToDashboard} startCreateKey={0} key="demo"/>
        </section>
      ) : (
        <>
          {section==='list' ? (
            <RealLoanList members={members} loading={loansLoading} data={loans} error={loanError}
              onRetry={()=>setRefreshLoans((k)=>k+1)} onNew={openNew}
              page={page} onPageChange={setPage}/>
          ) : (
            <RealLoanWizard key={wizardKey} members={members} loading={membersLoading} error={memberError}
              retry={()=>setRefreshMembers((k)=>k+1)} onBack={()=>setSection('list')}/>
          )}
          <div className="flex items-start gap-2 text-xs text-[#766348] px-1">
            <BookUser className="w-4 h-4 shrink-0"/>
            Les membres sont chargés depuis Supabase avec les droits de ton compte administrateur.
            L'annuaire ne prouve pas l'éligibilité à un prêt.
          </div>
        </>
      )}
    </div>
  );
}
