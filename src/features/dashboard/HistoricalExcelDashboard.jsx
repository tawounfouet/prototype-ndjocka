import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookUser, HandCoins, RefreshCcw, ShieldAlert, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { listLoanSummaries } from '../loans/api/loansRepository';

const CARD = 'rounded-2xl border border-[#E4D3B2] bg-gradient-to-br from-[#FFFCF6] to-[#F7EBD7] p-4 shadow-sm';

function exactCents(value) {
  const match = String(value ?? '').match(/^([0-9]+)(?:\.([0-9]{1,2}))?$/);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number(((match[2] || '') + '00').slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

function sourceCents(value) {
  if (!/^[0-9]+$/.test(String(value ?? ''))) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

const money = (cents) => new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency: 'EUR'
}).format(cents / 100);

/** Restricted, genuinely source-backed dashboard. Other dashboard data remains demo-only locally. */
export function HistoricalExcelDashboard({ onOpenLoans }) {
  const [loans, setLoans] = useState([]);
  const [repaymentsCount, setRepaymentsCount] = useState(null);
  const [memberCount, setMemberCount] = useState(null);
  const [total, setTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    async function load() {
      if (!supabase) throw new Error('Supabase non configuré');
      const [portfolio, repayment, directory] = await Promise.all([
        listLoanSummaries(supabase, {page:0,pageSize:50}),
        supabase.from('ndjocka_historical_repayments')
          .select('repayment_ref', {count:'exact', head:true}),
        supabase.from('ndjocka_members')
          .select('member_ref', {count:'exact', head:true})
      ]);
      if (repayment.error) throw repayment.error;
      if (directory.error) throw directory.error;
      if (portfolio.total !== portfolio.items.length) {
        throw new Error('La page ne contient pas la totalité du portefeuille');
      }
      if (active) {
        setLoans(portfolio.items);
        setTotal(portfolio.total);
        setRepaymentsCount(repayment.count);
        setMemberCount(directory.count);
      }
    }
    load().catch(() => {
      if (active) {setError('Lecture des données Excel indisponible ou non autorisée.');setLoans([]);}
    }).finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
  }, [refresh]);

  const metrics = useMemo(() => {
    if (total === null || total !== loans.length) return null;
    let initial=0, paid=0, displayedBalance=0, open=0, settled=0;
    for (const loan of loans) {
      const amount=exactCents(loan.principal_initial);
      const repaid=sourceCents(loan.source_repaid_control_cents);
      const balance=sourceCents(loan.source_balance_control_cents);
      if (amount === null || repaid === null || balance === null) return null;
      initial += amount;paid += repaid;displayedBalance += balance;
      if (loan.source_status === 'OUVERT') open += 1;
      if (loan.source_status === 'SOLDÉ') settled += 1;
    }
    return {initial,paid,displayedBalance,open,settled};
  }, [loans,total]);

  const cards = metrics ? [
    {label:'Prêts inscrits dans Excel',value:String(total),icon:HandCoins},
    {label:'Capital initial inscrit',value:money(metrics.initial),icon:HandCoins},
    {label:'Principal remboursé inscrit',value:money(metrics.paid),icon:RefreshCcw},
    {label:'Reste affiché par Excel',value:money(metrics.displayedBalance),icon:ShieldAlert},
    {label:'Remboursements saisis',value:repaymentsCount===null?'À vérifier':String(repaymentsCount),icon:BookUser},
    {label:'Membres du référentiel',value:memberCount===null?'À vérifier':String(memberCount),icon:Users}
  ] : [];

  return <section className="space-y-4" aria-label="Vue Excel 2026">
    <div className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-[#98722B] uppercase">
            Données Supabase - source Excel 2026
          </p>
          <h1 className="font-serif font-bold text-xl mt-1 text-[#2A2014]">Vue historique pour la recette</h1>
          <p className="text-sm text-[#786345] mt-1">
            Montants saisis dans le classeur du commanditaire, pas des soldes ni des paiements certifiés.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="rounded-lg border border-[#D7C39F] bg-white px-3 py-2 text-sm" onClick={()=>setRefresh(x=>x+1)}>Actualiser</button>
          <button type="button" className="rounded-lg bg-[#C38C24] text-[#261805] px-3 py-2 text-sm font-bold" onClick={onOpenLoans}>Voir les prêts</button>
        </div>
      </div>
    </div>
    {loading ? <p role="status" className={CARD}>Chargement des données du classeur...</p>
      : error ? <div role="alert" className={CARD}><AlertCircle className="inline h-4 w-4 mr-2"/>{error}</div>
      : !metrics ? <div role="alert" className={CARD}>Rapprochement de la vue incomplet. Ne pas utiliser les indicateurs.</div>
      : <>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(({label,value,icon:Icon})=><article key={label} className={CARD}>
            <Icon className="h-5 w-5 text-[#996B20]" aria-hidden="true"/>
            <p className="mt-2 text-xs text-[#796343]">{label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#2A2014]">{value}</p>
            <p className="mt-2 text-[10px] font-bold text-[#866D48]">SOURCE NON CERTIFIÉE</p>
          </article>)}
        </div>
        <p className={CARD}>
          Statuts du classeur : {metrics.open} OUVERT et {metrics.settled} SOLDÉ.
          Ils ne constituent pas une validation métier ou comptable.
        </p>
        <div className="rounded-xl border border-[#E4C392] bg-[#FFF1D8] p-4" role="note">
          <p className="font-bold text-sm text-[#84551E]">HIST-001 - P002-26 : 0,13 € à rapprocher</p>
          <p className="text-xs text-[#806542] mt-1">
            Le reste affiché dans Excel diffère du calcul arithmétique brut de 0,13 €.
            La valeur source est conservée telle quelle, sans correction automatique.
          </p>
        </div>
      </>}
  </section>;
}
