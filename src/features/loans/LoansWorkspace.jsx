import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, BookUser, Calculator, ChevronLeft, ChevronRight, Database, Eye, LockKeyhole, Plus, RefreshCcw, Search, ShieldCheck } from 'lucide-react';
import { supabase, isLocalRecette } from '../../lib/supabase';
import { loanStatusLabel } from './lib/loanInsights';
import { LoanCapitalOverview, LoanDataOrigin, LoanProjectionChart } from './components/LoanVisuals';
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

function principalLabel(loan) {
  if (loan?.principal_initial == null || !Number.isFinite(Number(loan.principal_initial))) {
    return 'À confirmer';
  }
  if (loan.currency_code !== 'EUR') {
    return String(loan.principal_initial) + ' ' + (loan.currency_code || '(devise inconnue)');
  }
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(Number(loan.principal_initial));
}

function RealLoanList({ members, loading, data, error, onRetry, onNew, page, onPageChange }) {
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const items = data?.items ?? [];
  const selected = items.find((loan) => loan.id === selectedLoanId) ?? null;
  const byRef = new Map(members.map((member) => [member.memberRef, member.displayName]));
  const total = data?.total ?? null;

  return (
    <div className="space-y-4">
      <section className={PANEL + ' bg-gradient-to-br from-[#FFFDF8] to-[#F7EBD6]'}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-widest font-bold text-[#9A6E22]">Portefeuille consultable</p>
            <h2 className="font-serif text-xl font-bold text-[#2A2014] mt-1">Prêts enregistrés dans Supabase</h2>
            <p className="text-sm text-[#77664D] mt-1">Consultation autorisée uniquement, montants sources non certifiés.</p>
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
          <h3 className="font-serif text-lg font-bold mt-3">Aucun prêt visible</h3>
          <p className="text-sm text-[#77664D] mt-2">Aucun prêt n'est accessible dans le référentiel sélectionné.</p>
        </div>
      ) : (
        <>
          <LoanCapitalOverview loans={items} total={total} page={page}/>
          <section className={PANEL}>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="font-serif text-lg font-bold text-[#2F2111]">Liste des prêts</h3>
              <span className="text-xs font-semibold text-[#866633]">Lecture seule</span>
            </div>
            <div className="grid gap-3" role="list" aria-label="Prêts Supabase">
              {items.map((loan) => (
                <div role="listitem" key={loan.id}
                  className="rounded-2xl border border-[#E6D6B6] bg-gradient-to-br from-[#FFFCF6] to-[#F8EEDD] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif text-base font-bold text-[#2D2112]">
                      {loan.loan_ref || loan.source_ref || 'Référence non attribuée'}
                    </p>
                    <p className="text-xs text-[#79684E] mt-1">
                      {(byRef.get(loan.member_ref) || 'Membre à identifier') + ' - ' + loan.member_ref}
                    </p>
                    <p className="text-sm font-bold text-[#775017] mt-2">Capital initial : {principalLabel(loan)}</p>
                    <span className="inline-flex mt-2 rounded-full bg-[#F0E2C3] border border-[#E0CAA1] text-[#795A29] text-[11px] font-medium px-2.5 py-1">
                      {loanStatusLabel(loan.status)}
                    </span>
                  </div>
                  <button type="button" className={SECONDARY}
                    aria-expanded={selectedLoanId === loan.id}
                    onClick={() => setSelectedLoanId((previous) => previous === loan.id ? null : loan.id)}>
                    <Eye className="w-4 h-4 inline mr-1"/> Détail
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#77664D]">
                Page {page + 1}{total === null ? '' : ' - ' + total + ' prêt(s) au total'}
              </p>
              <div className="flex gap-2">
                <button type="button" className={SECONDARY}
                  onClick={() => {setSelectedLoanId(null); onPageChange(page - 1);}}
                  disabled={page === 0}>
                  <ChevronLeft className="w-4 h-4 inline"/> Précédent
                </button>
                <button type="button" className={SECONDARY}
                  onClick={() => {setSelectedLoanId(null); onPageChange(page + 1);}}
                  disabled={total !== null ? (page + 1) * 12 >= total : items.length < 12}>
                  Suivant <ChevronRight className="w-4 h-4 inline"/>
                </button>
              </div>
            </div>
          </section>
          {selected && (
            <section role="region" aria-label="Détail du prêt" className={PANEL + ' border-[#D2B47C]'}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-[#916624] font-semibold">Fiche de consultation</p>
                  <h3 className="font-serif text-xl font-bold mt-1">
                    {selected.loan_ref || selected.source_ref || 'Prêt sans référence'}
                  </h3>
                </div>
                <button type="button" className={SECONDARY} onClick={() => setSelectedLoanId(null)}>
                  Fermer le détail
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  ['Bénéficiaire', (byRef.get(selected.member_ref) || 'À confirmer') + ' - ' + selected.member_ref],
                  ['Capital initial', principalLabel(selected)],
                  ['Statut source', loanStatusLabel(selected.status)],
                  ["Date d'octroi", formatUnknown(selected.granted_on)],
                  ['Date de décaissement', formatUnknown(selected.disbursed_on)],
                  ['Échéance', formatUnknown(selected.due_on)],
                  ['Origine', formatUnknown(selected.source_kind)],
                  ['Taux mensuel', 'Non certifié - consulter le dossier source']
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-[#F7ECD8] border border-[#E6D4B2] p-3">
                    <p className="text-xs text-[#806B4C]">{label}</p>
                    <p className="text-sm font-semibold text-[#322513] mt-1">{value}</p>
                  </div>
                ))}
              </div>
              {selected.source_ref === 'P002-26' && (
                <p className="text-sm font-semibold text-[#974923] mt-3">
                  HIST-001 : écart de 0,13 € à rapprocher. Solde non certifié.
                </p>
              )}
              <p className="text-xs text-[#755F40] mt-4">
                Aucun calcul de capital restant dû ni d'intérêts encaissés : les événements financiers
                et les règles contractuelles n'ont pas été certifiés. Cette fiche n'autorise aucune écriture.
              </p>
            </section>
          )}
        </>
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
        <p className="text-sm text-[#79664A] mt-2">Simulation non contractuelle - aucune demande n'est enregistrée.</p>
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
        <p className="mt-1 text-xs text-[#725D3F]">Recherche dans l'annuaire Supabase autorisé. Aucun membre présélectionné.</p>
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
          <LoanProjectionChart rows={simulation}/>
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
 * Single read-only Supabase workspace. Simulation is a local, non-persisted view.
 * The former demonstration module remains in the codebase as a design reference,
 * not as a second competing workflow.
 */
export function LoansWorkspace({ onGoToDashboard, startCreateKey = 0, supabaseClient = supabase }) {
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
      setSection('create');
      setWizardKey((key) => key + 1);
    }
  }, [startCreateKey]);

  useEffect(() => {
    let active = true;
    setMembersLoading(true);
    setMemberError(null);
    listAdminMembers(supabaseClient).then(
      (items) => {if (active) setMembers(items);},
      (error) => {if (active) {setMembers([]); setMemberError(classifyLoanDataError(error));}}
    ).finally(() => {if (active) setMembersLoading(false);});
    return () => {active = false;};
  }, [refreshMembers, supabaseClient]);

  useEffect(() => {
    if (section !== 'list') return;
    let active = true;
    setLoansLoading(true);
    setLoanError(null);
    listLoanSummaries(supabaseClient, {page, pageSize:12}).then(
      (result) => {if (active) setLoans(result);},
      (error) => {if (active) {setLoans(null); setLoanError(classifyLoanDataError(error));}}
    ).finally(() => {if (active) setLoansLoading(false);});
    return () => {active = false;};
  }, [section, page, refreshLoans, supabaseClient]);

  const openNew = () => {setWizardKey((key) => key + 1); setSection('create');};

  return (
    <div className="w-full min-w-0 space-y-4 text-[#291F12]">
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#98722B]">LES AMIS DU NDJOCKA</p>
          <h1 className="font-serif font-bold text-2xl mt-1">Gestion des prêts</h1>
          <p className="text-sm text-[#766044] mt-1">
            Une expérience unifiée : consultation sécurisée et simulation indicative sans sauvegarde.
          </p>
        </div>
        <button type="button" className={SECONDARY} onClick={onGoToDashboard}>
          <ArrowLeft className="w-4 h-4 inline mr-1"/> Tableau de bord
        </button>
      </section>

      <LoanDataOrigin local={isLocalRecette} simulated={section === 'create'}/>
      <nav className="rounded-2xl border border-[#E4D3B2] bg-[#FDFBF6] p-2 flex flex-wrap gap-2" aria-label="Parcours du module Prêts">
        <button type="button" aria-current={section === 'list' ? 'page' : undefined}
          className={section === 'list' ? CTA : SECONDARY} onClick={() => setSection('list')}>
          <ShieldCheck className="w-4 h-4 inline mr-1"/> Consultation Supabase
        </button>
        <button type="button" aria-current={section === 'create' ? 'page' : undefined}
          className={section === 'create' ? CTA : SECONDARY} onClick={openNew}>
          <Calculator className="w-4 h-4 inline mr-1"/> Préparer un dossier
        </button>
      </nav>

      {section === 'list' ? (
        <RealLoanList members={members} loading={loansLoading} data={loans} error={loanError}
          onRetry={() => setRefreshLoans((key) => key + 1)} onNew={openNew}
          page={page} onPageChange={setPage}/>
      ) : (
        <RealLoanWizard key={wizardKey} members={members} loading={membersLoading} error={memberError}
          retry={() => setRefreshMembers((key) => key + 1)} onBack={() => setSection('list')}/>
      )}

      <div className="flex items-start gap-2 text-xs text-[#766348] px-1">
        <BookUser className="w-4 h-4 shrink-0"/>
        Les bénéficiaires et prêts consultés viennent de Supabase sous contrôle RLS.
        L'annuaire ne prouve pas l'éligibilité. Les graphiques de simulation ne sont pas des écritures financières.
      </div>
    </div>
  );
}
