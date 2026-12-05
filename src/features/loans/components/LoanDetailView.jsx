import {
  ArrowLeft, ArrowRight, CalendarDays, Coins, Database,
  LockKeyhole, ShieldAlert, UserRound, ClipboardList
} from 'lucide-react';
import { buildLoanDetailModel } from '../lib/loanDetailModel';

const PANEL = 'min-w-0 overflow-hidden rounded-2xl border border-[#E6D6B6] bg-[#FFFCF7] p-4 sm:p-5 shadow-sm';
const SECONDARY = 'rounded-xl border border-[#D7C39F] bg-[#F7F0E2] text-[#5D4220] px-4 py-2.5 text-sm font-semibold hover:bg-[#F1E3C9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78833]';
const CTA = 'rounded-xl bg-gradient-to-r from-[#E5BB63] to-[#C38C24] text-[#261805] px-4 py-2.5 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78833]';

const STATE_TEXT = {
  source_unverified: 'SOURCE NON CERTIFIÉE',
  missing: 'À CONFIRMER',
  unsupported: 'NON DISPONIBLE'
};

function FactCard({ label, item, featured = false }) {
  const muted = item.state !== 'source_unverified';
  return (
    <div className={'min-w-0 rounded-xl border p-3 sm:p-4 ' +
      (featured
        ? 'border-[#E6D4B2] bg-gradient-to-br from-[#FFFCF6] to-[#F4E9D3]'
        : 'border-[#E9DBBF] bg-[#F7F0E2]')}>
      <dt className="text-xs font-semibold text-[#86602C]">{label}</dt>
      <dd className={'mt-2 break-words font-serif font-bold leading-snug ' +
        (featured ? 'text-xl sm:text-2xl ' : 'text-base ') +
        (muted ? 'text-[#806A4B]' : 'text-[#302213]')}>
        {item.value}
      </dd>
      <p className="mt-2 text-[10px] tracking-wide font-bold text-[#866D48]">
        {STATE_TEXT[item.state]}
      </p>
      <p className="mt-1 text-xs text-[#806B4C]">{item.note}</p>
    </div>
  );
}

function LoanScheduleUnavailable({ item }) {
  return (
    <section className={PANEL} aria-label="Échéancier contractuel">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-5 w-5 shrink-0 text-[#9B7027]" aria-hidden="true"/>
        <h3 className="font-serif text-lg font-bold text-[#302213]">Échéancier contractuel</h3>
      </div>
      <p className="mt-2 text-sm text-[#7C6648]">
        Consultation des échéances et mouvements certifiés
      </p>
      <div role="status"
        className="mt-4 flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#DAC7A5] bg-[#FBF6EB] px-5 py-7 text-center">
        <span className="rounded-full bg-[#F0E1C5] p-3 text-[#9B7027]">
          <LockKeyhole className="h-6 w-6" aria-hidden="true"/>
        </span>
        <p className="mt-3 font-serif font-bold text-[#3A2915]">Non disponible</p>
        <p className="mt-2 text-sm text-[#806B4C]">{item.value}</p>
        <p className="mt-2 max-w-sm text-xs text-[#806B4C]">
          Les règles et événements financiers nécessaires ne sont pas certifiés.
          Aucun échéancier ni graphique réel n'est déduit.
        </p>
      </div>
    </section>
  );
}

/**
 * Dedicated single-loan screen. The source loan and optional member are supplied
 * exclusively by the existing RLS-protected LoansWorkspace read path.
 */
export function LoanDetailView({ loan, members = [], onBack, onPrepareSimulation,
  repayments = [], repaymentsLoading = false, repaymentsError = null }) {
  const model = buildLoanDetailModel(loan, members);
  return (
    <section role="region" aria-label="Détail du prêt" className="min-w-0 space-y-4">
      <header className={PANEL + ' bg-gradient-to-br from-[#FFFDF8] to-[#F7EBD6]'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className={SECONDARY} onClick={onBack}>
            <ArrowLeft className="mr-1 inline h-4 w-4" aria-hidden="true"/> Retour à la liste
          </button>
          <span className="rounded-lg border border-[#DCC494] bg-[#F9EBCD] px-3 py-1 text-[11px] font-bold text-[#62471E]">
            LECTURE SEULE - SOURCE NON CERTIFIÉE
          </span>
        </div>
        <div className="mt-4 rounded-xl bg-[#251A0D] px-4 py-3 text-[#F4DEA9]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Fiche de consultation / P1.1</p>
          <h2 className="mt-1 break-words font-serif text-2xl font-bold text-white">
            Détail du prêt {model.reference.value}
          </h2>
        </div>
        <div className="mt-4 flex flex-wrap items-start gap-3">
          <div className="rounded-xl bg-[#F0D8A5] p-3">
            <UserRound className="h-5 w-5 text-[#6D4917]" aria-hidden="true"/>
          </div>
          <div className="min-w-0 flex-1">
            <p className="break-words font-serif text-lg font-bold text-[#302213]">{model.memberName.value}</p>
            <p className="mt-1 text-xs text-[#786345]">
              Référence membre : {model.memberRef.value}
            </p>
            <p className="mt-2 text-xs text-[#786345]">
              Statut déclaré par la source : <strong>{model.status.value}</strong>
              {' '}(non certifié)
            </p>
          </div>
        </div>
      </header>

      <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
        <FactCard label="Capital initial" item={model.principal} featured/>
        <FactCard label="Taux mensuel source (non certifié)" item={model.rate} featured/>
        <FactCard label="Solde restant certifié" item={model.certifiedOutstandingBalance} featured/>
      </dl>

      <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">
        <section className={PANEL} aria-label="Conditions et dates source">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 shrink-0 text-[#9B7027]" aria-hidden="true"/>
            <h3 className="font-serif text-lg font-bold text-[#302213]">Conditions et dates source</h3>
          </div>
          <p className="mt-2 text-sm text-[#7C6648]">
            Les dates présentes sont déclaratives, jamais déduites.
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <FactCard label="Date du prêt (saisie Excel)" item={model.sourceLoanOn}/>
            <FactCard label="Date d'octroi certifiée" item={model.grantedOn}/>
            <FactCard label="Décaissement" item={model.disbursedOn}/>
            <FactCard label="Échéance" item={model.dueOn}/>
            <FactCard label="Statut original" item={model.sourceStatus}/>
          </dl>
        </section>

        <LoanScheduleUnavailable item={model.certifiedSchedule}/>
      </div>


      {loan.source_kind === 'historical' && (
        <section className={PANEL} aria-label="Remboursements historiques du classeur">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 shrink-0 text-[#9B7027]" aria-hidden="true"/>
            <h3 className="font-serif text-lg font-bold text-[#302213]">Remboursements saisis dans Excel</h3>
          </div>
          <p className="mt-2 text-sm text-[#7C6648]">
            Montants de principal et dates tels que saisis dans le classeur. Aucune preuve bancaire
            ni validation comptable ne sont déduites.
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FactCard label="Principal remboursé (contrôle Excel)" item={model.sourceRepaidControl}/>
            <FactCard label="Reste affiché (Excel - non certifié)" item={model.sourceBalanceControl}/>
          </dl>
          {repaymentsLoading ? <p role="status" className="mt-4 text-sm">Chargement des mouvements source...</p>
            : repaymentsError ? <p role="alert" className="mt-4 text-sm text-[#9B4A32]">{repaymentsError.message}</p>
            : repayments.length===0 ? <p role="status" className="mt-4 text-sm">Aucun remboursement saisi pour ce prêt.</p>
            : <div className="mt-4 overflow-x-auto rounded-xl border border-[#E6D6B6]">
                <table className="w-full min-w-[530px] text-left text-sm">
                  <thead className="bg-[#F4E9D3]"><tr>
                    <th scope="col" className="p-3">Référence</th>
                    <th scope="col" className="p-3">Mois saisi</th>
                    <th scope="col" className="p-3">Principal source</th>
                    <th scope="col" className="p-3">Contrôle Excel</th>
                  </tr></thead>
                  <tbody>
                    {repayments.map((entry) => (
                      <tr key={entry.repayment_ref} className="border-t border-[#EADDC6]">
                        <td className="p-3 font-semibold">{entry.repayment_ref}</td>
                        <td className="p-3">{entry.source_paid_on || 'À vérifier'}</td>
                        <td className="p-3">{new Intl.NumberFormat('fr-FR',{
                          style:'currency',currency:'EUR'
                        }).format(Number(entry.principal_amount))}</td>
                        <td className="p-3">{entry.source_control} (non certifié)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>}
        </section>
      )}

      <section className={PANEL} aria-label="Traçabilité des données">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 shrink-0 text-[#9B7027]" aria-hidden="true"/>
          <h3 className="font-serif text-lg font-bold text-[#302213]">Traçabilité et provenance</h3>
        </div>
        <p className="mt-2 text-sm text-[#7C6648]">
          L'enregistrement technique ne vaut ni octroi ni décaissement.
        </p>
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FactCard label="Origine" item={model.sourceKind}/>
          <FactCard label="Référence source" item={model.sourceRef}/>
          <FactCard label="Enregistrement technique" item={model.registeredAt}/>
        </dl>
        {model.historicalIssue && (
          <p role="note" className="mt-4 rounded-xl border border-[#E8C994] bg-[#FFF1D8] p-3 text-sm font-semibold text-[#8D541E]">
            {model.historicalIssue}
          </p>
        )}
      </section>

      <div role="note" className="flex items-start gap-3 rounded-xl border border-[#DAC7A5] bg-[#F8EBD2] p-4">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#8F6120]" aria-hidden="true"/>
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#5D421D]">Données sources non certifiées</p>
          <p className="mt-1 text-xs text-[#765D39]">{model.certification}.
            Aucun calcul de capital restant dû ni d'intérêts encaissés.
            Cette fiche n'autorise aucune écriture financière.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#806B4C]">
          <Coins className="h-4 w-4" aria-hidden="true"/>
          Les hypothèses de simulation sont traitées dans un parcours distinct.
        </div>
        <button type="button" onClick={onPrepareSimulation} className={CTA}>
          Préparer une simulation indépendante
          <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true"/>
        </button>
      </div>
    </section>
  );
}
