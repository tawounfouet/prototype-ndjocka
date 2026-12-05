import React from 'react';
import { CalendarDays, Wallet } from 'lucide-react';
import { OperationIcon } from '../../shared/ui/OperationIcon';

export const DASHBOARD_MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const STATUSES = {
  green: 'bg-[#DCF5E3] text-[#1D7A3C] border border-[#B5E7C4]',
  amber: 'bg-[#F9EBC8] text-[#8E6214] border border-[#EBD296]',
  red: 'bg-[#FDE2E1] text-[#B92B27] border border-[#F5BDBA]'
};

/** Pure visual layer extracted from the original dashboard. No Supabase or demoData imports. */
export function DashboardLayout({
  sourceKind = 'local', filters, kpis = [], distribution = [],
  distributionTitle = 'Répartition des fonds', distributionNote = '',
  operations = [], quickActions = [], schedules = [],
  provenanceLabel = 'Données de démonstration', footerNote = '',
  anomalies = [], loading = false, error = null, onRefresh = null
}) {
  const displayedKpis = (loading || error) && !kpis.length
    ? Array.from({length:8},(_,index)=>({
      icon:Wallet,label:'Indicateur '+(index+1),
      value:loading?'Chargement...':'Indisponible',help:'Aucune donnée fictive substituée'
    })) : kpis;
  return (
    <div className="space-y-4" data-dashboard-design="ndjocka-legacy" data-dashboard-source={sourceKind}>
      <section className="rounded-2xl bg-[#FDFBF6] border border-[#E4D3B2] p-4 sm:p-5 shadow-sm" aria-label="Filtres du tableau de bord">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-serif font-bold text-lg text-[#21180E]">Vue d'ensemble</h2>
            <p className="text-xs text-[#706044]">{filters.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && <button type="button" onClick={onRefresh}
              className="rounded-lg border border-[#D7C39F] bg-white px-3 py-1.5 text-xs text-[#594323] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              Actualiser
            </button>}
            <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-[#F5E9CE] text-[#6B4E16]">{provenanceLabel}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs font-semibold text-[#4C3D28]">
            <span>Année</span>
            <select aria-label="Année" value={filters.year} onChange={(e) => filters.onYearChange(e.target.value)} className="block w-full rounded-xl border border-[#B79C70] bg-white py-2.5 px-3 text-sm text-[#21180E] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              {filters.years.map((fy) => <option key={fy.value} value={fy.value}>{fy.label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#4C3D28]">
            <span>Vue</span>
            <select aria-label="Vue" value={filters.mode} onChange={(e) => filters.onModeChange(e.target.value)} className="block w-full rounded-xl border border-[#B79C70] bg-white py-2.5 px-3 text-sm text-[#21180E] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              {filters.modes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#4C3D28]">
            <span>Période</span>
            <select aria-label="Période" value={filters.month} onChange={(e) => filters.onMonthChange(e.target.value)} className="block w-full rounded-xl border border-[#B79C70] bg-white py-2.5 px-3 text-sm text-[#21180E] font-semibold focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
              {filters.months.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-3 text-[11px] text-[#7D6542]">{filters.note}</p>
      </section>

      {loading && <p role="status" className="rounded-xl bg-[#FDFBF6] border border-[#E4D3B2] p-4 text-sm text-[#706044]">Chargement des données...</p>}
      {error && <p role="alert" className="rounded-xl bg-[#FFF1D8] border border-[#E4D3B2] p-4 text-sm text-[#84551E]">{error}</p>}
      <section aria-label="Huit indicateurs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {displayedKpis.map((kpi) => {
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

      {!!anomalies.length && <section role="note" aria-label="Rapprochement des sources" className="rounded-xl border border-[#E4C392] bg-[#FFF1D8] p-4 space-y-1">
        <h3 className="font-serif font-bold text-[#84551E]">Rapprochements à confirmer</h3>
        {anomalies.map((issue) => <p key={issue.code} className="text-sm text-[#73552F]">
          {issue.code} - {issue.loanRef} : {issue.deltaText} ({issue.status}, source non certifiée)
        </p>)}
      </section>}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <article className="bg-[#FDFBF6] border border-[#E4D3B2] rounded-2xl p-4 shadow-sm">
          <h2 className="font-serif text-[16px] font-bold text-[#21180E] mb-1">{distributionTitle}</h2>
          <p className="text-[11px] text-[#816A48] mb-4">{distributionNote}</p>
          <div className="space-y-4">
            {!distribution.length && <p className="text-sm text-[#816A48]">Non calculable sur cette période avec les dates disponibles.</p>}
            {distribution.map((fund) => (
              <div key={fund.name}>
                <div className="flex justify-between gap-2 text-xs mb-1.5">
                  <span className="font-semibold text-[#45321B]">{fund.name}</span>
                  <span className="text-[#775B2D]">{fund.percent}% {fund.valueText ? `- ${fund.valueText}` : ''}</span>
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
            <p className="text-[11px] text-[#816A48] mb-3">{schedule.note} - {filters.yearLabel}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {DASHBOARD_MONTHS.map((label, index) => (
                <div key={label} className="rounded-lg bg-[#F5ECDE] px-2.5 py-2 border border-[#EBDEC4] min-w-0">
                  <div className="text-[11px] font-bold text-[#594323]">{label}</div>
                  <div className="text-[10px] text-[#877257]">{schedule.placeholder || 'À renseigner'}</div>
                  {Number(filters.month) === index + 1 && <span className="sr-only">Mois sélectionné</span>}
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
                {!operations.length && <tr><td colSpan={5} className="px-3 py-5 text-[#826F51]">Aucune opération source disponible pour cette période.</td></tr>}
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
        <CalendarDays className="w-4 h-4 shrink-0"/> {footerNote}
      </p>
    </div>
  );
}

