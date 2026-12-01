import React, { useMemo, useState } from 'react';
import { Coins, Wallet, HandCoins, TrendingUp, Receipt, Users, Hourglass, CalendarDays, Plus, PiggyBank, RefreshCw, ClipboardCheck } from 'lucide-react';
import { REPARTITION_DATA } from '../../data/demoData';
import { OperationIcon } from '../../shared/ui/OperationIcon';
import { formatEuro } from '../../shared/lib/money';

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const YEARS = Array.from({ length: 11 }, (_, i) => 'FY' + String(25 + i));

const STATUSES = {
  green: 'bg-[#DCF5E3] text-[#1D7A3C] border border-[#B5E7C4]',
  amber: 'bg-[#F9EBC8] text-[#8E6214] border border-[#EBD296]',
  red: 'bg-[#FDE2E1] text-[#B92B27] border border-[#F5BDBA]'
};

/**
 * Affichage exploratoire uniquement.
 * MTD / YTD et FY sont des repères de démonstration tant que DEC-001, 002, 003 et 018 sont PENDING.
 * Les événements démonstratifs existants sont datés FY26 / novembre. Aucune valeur historique n'est extrapolée.
 */
export function filterDemoOperations(operations, year, mode, month) {
  return operations.filter((op) => {
    const operationYear = op.demoFY || 'FY26';
    const operationMonth = Number(op.demoMonth || 11);
    return operationYear === year && (mode === 'MTD' ? operationMonth === Number(month) : operationMonth <= Number(month));
  });
}

export function DashboardOverview({ operations, onOpenModal, onCreateLoan }) {
  const [year, setYear] = useState('FY26');
  const [mode, setMode] = useState('YTD');
  const [month, setMonth] = useState('11');
  const demoOperations = useMemo(() => filterDemoOperations(operations, year, mode, month), [operations, year, mode, month]);

  // Seuls les montants explicitement présents dans des écritures fictives sont totalisés.
  // Les postes dont la définition métier n'a pas été validée restent non calculés.
  const sumDemo = (type) => demoOperations.filter((op) => op.type === type).reduce((sum, op) => sum + (Number(op.amount) || 0), 0);
  const kpis = [
    { icon: Coins, label: 'Cotisations cumulées à date', value: formatEuro(sumDemo('cotisation')), help: 'Somme des cotisations de démonstration' },
    { icon: PiggyBank, label: "Valeur totale de l'épargne", value: formatEuro(sumDemo('epargne')), help: 'Opérations de démonstration, solde non défini' },
    { icon: HandCoins, label: 'Prêts accordés', value: formatEuro(sumDemo('pret')), help: 'Ratio non remboursé : à définir' },
    { icon: TrendingUp, label: 'Intérêts perçus / prévus en décembre', value: 'À définir', help: 'Calculs et référence de décembre à confirmer' },
    { icon: Receipt, label: 'Remboursements effectués', value: formatEuro(sumDemo('remboursement')), help: 'Somme des remboursements de démonstration' },
    { icon: Users, label: 'Membres actifs', value: 'À définir', help: 'Règles de statut à confirmer' },
    { icon: Wallet, label: 'Prêts actifs', value: 'À définir', help: 'Règles de clôture à confirmer' },
    { icon: Hourglass, label: 'Nombre total de retards', value: 'À définir', help: 'Périmètre des retards à confirmer' }
  ];

  const quickActions = [
    { label: 'Nouveau prêt', icon: Plus, action: onCreateLoan, primary: true },
    { label: 'Enregistrer une cotisation', icon: Coins, action: () => onOpenModal('cotisation') },
    { label: 'Saisir une épargne', icon: PiggyBank, action: () => onOpenModal('epargne') },
    { label: 'Enregistrer un remboursement', icon: RefreshCw, action: () => onOpenModal('remboursement') },
    { label: 'Saisir une présence / absence / retard', icon: ClipboardCheck, action: () => onOpenModal('presence') }
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-[#FDFBF6] border border-[#E4D3B2] p-4 sm:p-5 shadow-sm" aria-label="Filtres du tableau de bord">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-serif font-bold text-lg text-[#21180E]">Vue d'ensemble</h2>
            <p className="text-xs text-[#706044]">Filtres exploratoires - définitions FY et MTD/YTD à valider</p>
          </div>
          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-[#F5E9CE] text-[#6B4E16]">Données de démonstration</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs font-semibold text-[#4C3D28]">
            <span>Année</span>
            <select aria-label="Année" value={year} onChange={(e) => setYear(e.target.value)} className="block w-full rounded-xl border border-[#B79C70] bg-white py-2.5 px-3 text-sm text-[#21180E] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              {YEARS.map((fy) => <option key={fy} value={fy}>{fy}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#4C3D28]">
            <span>Vue</span>
            <select aria-label="Vue" value={mode} onChange={(e) => setMode(e.target.value)} className="block w-full rounded-xl border border-[#B79C70] bg-white py-2.5 px-3 text-sm text-[#21180E] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              <option value="MTD">Périodique (MTD)</option>
              <option value="YTD">Cumulée (YTD)</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#4C3D28]">
            <span>Période</span>
            <select aria-label="Période" value={month} onChange={(e) => setMonth(e.target.value)} className="block w-full rounded-xl border border-[#B79C70] bg-white py-2.5 px-3 text-sm text-[#21180E] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              {MONTHS.map((label, index) => <option key={label} value={String(index + 1)}>{label}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-3 text-[11px] text-[#7D6542]">
          {year} · {mode === 'MTD' ? 'Périodique' : 'Cumulée'} · {MONTHS[Number(month) - 1]}.
          Les calculs affichés sont uniquement des simulations sur les opérations fictives présentes.
          La signification comptable de chaque KPI reste à valider.
        </p>
      </section>

      <section aria-label="Huit indicateurs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <article key={kpi.label} className="min-w-0 flex gap-3 items-start rounded-xl bg-gradient-to-b from-[#FFFDF8] to-[#F7EFE0] border border-[#E4D3B2] px-4 py-4 shadow-sm">
              <span className="w-10 h-10 shrink-0 rounded-full bg-[#F0D8A5] flex items-center justify-center"><Icon className="w-5 h-5 text-[#694712]" /></span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#67543A] leading-tight">{kpi.label}</p>
                <p className="font-bold text-[18px] text-[#20180F] mt-1 break-words">{kpi.value}</p>
                <p className="text-[10px] text-[#826F51] mt-1 leading-snug">{kpi.help}</p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <article className="bg-[#FDFBF6] border border-[#E4D3B2] rounded-2xl p-4 shadow-sm">
          <h2 className="font-serif text-[16px] font-bold text-[#21180E] mb-1">Répartition des fonds</h2>
          <p className="text-[11px] text-[#816A48] mb-4">Illustration fictive, non filtrée - ventilation à confirmer</p>
          <div className="space-y-4">
            {REPARTITION_DATA.map((fund) => (
              <div key={fund.name}>
                <div className="flex justify-between gap-2 text-xs mb-1.5">
                  <span className="font-semibold text-[#45321B]">{fund.name}</span>
                  <span className="text-[#775B2D]">{fund.percent}% - {formatEuro(fund.value)}</span>
                </div>
                <div className="bg-[#EFE6D4] h-2 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: fund.percent + '%', backgroundColor: fund.color }} />
                </div>
              </div>
            ))}
          </div>
        </article>
        {[
          { title: 'Bénéficiaires de la tontine', note: 'Attributions mensuelles à confirmer' },
          { title: 'Hôtes des réunions', note: 'Lieu et hôte de réunion non renseignés' }
        ].map((schedule) => (
          <article key={schedule.title} className="bg-[#FDFBF6] border border-[#E4D3B2] rounded-2xl p-4 shadow-sm">
            <h2 className="font-serif text-[16px] font-bold text-[#21180E] mb-1">{schedule.title}</h2>
            <p className="text-[11px] text-[#816A48] mb-3">{schedule.note} - {year}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {MONTHS.map((label, index) => (
                <div key={label} className="rounded-lg bg-[#F5ECDE] px-2.5 py-2 border border-[#EBDEC4] min-w-0">
                  <div className="text-[11px] font-bold text-[#594323]">{label}</div>
                  <div className="text-[10px] text-[#877257]">À renseigner</div>
                  {Number(month) === index + 1 && <span className="sr-only">Mois sélectionné</span>}
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <article className="xl:col-span-8 bg-[#FDFBF6] border border-[#E4D3B2] rounded-2xl p-4 shadow-sm">
          <h2 className="font-serif text-[16px] font-bold text-[#21180E] mb-3">Dernières opérations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[500px]">
              <thead><tr className="bg-[#EFE5D1] text-[#4C3D28] text-xs">
                <th className="py-2 px-3 rounded-l-lg">Date</th><th className="py-2 px-3">Opération</th>
                <th className="py-2 px-3">Membre</th><th className="py-2 px-3 text-right">Montant</th>
                <th className="py-2 px-3 text-center rounded-r-lg">Statut</th>
              </tr></thead>
              <tbody className="divide-y divide-[#EFE6D4] text-[13px]">
                {operations.slice(0, 7).map((op) => (
                  <tr key={op.id} className="hover:bg-[#FAF4E8]">
                    <td className="px-3 py-2.5 text-[#4E3F2A] whitespace-nowrap">{op.date}</td>
                    <td className="px-3 py-2.5 font-medium text-[#241B10]"><span className="inline-flex items-center gap-2"><OperationIcon type={op.type}/>{op.label}</span></td>
                    <td className="px-3 py-2.5 text-[#3E3120] whitespace-nowrap">{op.member}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-[#1D7A3C] whitespace-nowrap">{op.amountDisplay || 'Sans montant'}</td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap"><span className={'inline-block px-2 py-0.5 rounded-md border text-[11px] font-semibold ' + (STATUSES[op.statusTone] || STATUSES.amber)}>{op.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="xl:col-span-4 bg-[#FDFBF6] border border-[#E4D3B2] rounded-2xl p-4 shadow-sm">
          <h2 className="font-serif text-[16px] font-bold text-[#21180E] mb-3">Actions rapides</h2>
          <div className="space-y-2.5">
            {quickActions.map(({ label, icon: Icon, action, primary }) => (
              <button key={label} type="button" onClick={action} className={'w-full py-3 px-4 rounded-xl text-left text-[13px] font-semibold flex items-center gap-3 transition-all hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-[#9D6D17] ' + (primary ? 'gold-pill-active text-[#1E1508]' : 'bg-gradient-to-b from-[#FAF4E6] to-[#EFE2C6] border border-[#DFC798] text-[#2A1F10]')}>
                <Icon className="w-4 h-4 shrink-0"/><span>{label}</span>
              </button>
            ))}
          </div>
        </article>
      </section>
      <p className="flex items-start gap-2 text-xs text-[#6A5639] px-1">
        <CalendarDays className="w-4 h-4 shrink-0"/> Données fictives non persistées. Les bénéficiaires et les hôtes n'ont pas encore été attribués. La validation des règles métier reste nécessaire.
      </p>
    </div>
  );
}
