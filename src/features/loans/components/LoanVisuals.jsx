import React from 'react';
import { BarChart3, Coins, Database, LockKeyhole, ShieldCheck, Users } from 'lucide-react';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { aggregateVisibleLoans } from '../lib/loanInsights';
import { formatCents } from '../domain/referenceProjection';

const euro = (value) => new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2
}).format(value);

export function LoanDataOrigin({ local = false, simulated = false, origin = 'unknown' }) {
  const hostedSynthetic = !local && !simulated && origin === 'hosted_synthetic';
  const historical = !local && !simulated && origin === 'historical_uncertified';
  const mixed = !local && !simulated && origin === 'mixed_unverified';
  return (
    <div role="note" className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#DABF8A] bg-[#F9EBCD] px-4 py-3 text-[#62471E]">
      <div className="flex items-start gap-2">
        {simulated ? <LockKeyhole className="w-4 h-4 mt-0.5 shrink-0" /> : <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />}
        <div>
          <p className="text-xs font-bold uppercase tracking-wide">
            {simulated ? (local ? 'Recette locale - simulation fictive' : 'Simulation - aucune écriture') : local ? 'Recette locale - données fictives' : hostedSynthetic ? 'RECETTE HÉBERGÉE - DONNÉES FICTIVES' : historical ? 'HISTORIQUE SOURCE - NON CERTIFIÉ' : mixed ? 'PROVENANCE MIXTE - À VÉRIFIER' : 'Données Supabase - lecture seule'}
          </p>
          <p className="text-xs mt-1">
            {simulated
              ? 'Hypothèses non contractuelles. Aucun prêt, intérêt ou remboursement n’est enregistré.'
              : local
                ? 'Les fiches et prêts de test sont persistés localement, mais ne représentent aucune opération de l’association.'
                : hostedSynthetic
                  ? 'Les prêts TEST-LOAN sont synthétiques et ne représentent aucune opération de l’association.'
                  : historical
                    ? 'Historique importé sous réserve : montants, arrêtés et décisions métier non certifiés.'
                    : mixed
                      ? 'Plusieurs provenances sont visibles. Ne pas considérer le portefeuille comme certifié.'
                      : 'Informations issues de la base connectée. Montants et décisions métier à contrôler avant tout usage.'}
          </p>
        </div>
      </div>
      <span className="shrink-0 rounded-lg bg-white/70 border border-[#DCC494] px-3 py-1 text-[11px] font-bold">
        {simulated ? 'BROUILLON NON ENREGISTRÉ' : 'LECTURE SEULE'}
      </span>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note }) {
  return (
    <div className="rounded-2xl border border-[#E6D6B6] bg-gradient-to-br from-[#FFFCF6] to-[#F4E9D3] p-4 shadow-sm min-w-0">
      <div className="flex items-center justify-between gap-2 text-[#8F6728]">
        <p className="text-xs font-semibold">{label}</p>
        <span className="rounded-lg bg-[#EEDDAD] p-2"><Icon className="w-4 h-4" aria-hidden="true"/></span>
      </div>
      <p className="font-serif text-xl sm:text-2xl font-bold text-[#302213] mt-2 tabular-nums">{value}</p>
      <p className="text-[11px] text-[#7C6648] mt-1">{note}</p>
    </div>
  );
}

export function LoanCapitalOverview({ loans = [], total = null, page = 0 }) {
  const insight = aggregateVisibleLoans(loans);
  const scope = 'Page ' + (page + 1) + ' - ' + insight.displayed + ' prêt(s) affiché(s)';
  const hasCents = insight.chartData.length > 0;
  return (
    <section className="space-y-4" aria-label="Vue financière des prêts consultés">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard icon={Database} label="Prêts consultés" value={insight.displayed}
          note={total === null ? scope : scope + ' sur ' + total + ' au total'}/>
        <StatCard icon={Coins} label="Capital initial EUR affiché"
          value={hasCents ? formatCents(insight.totalCents) : 'À confirmer'}
          note={insight.excluded > 0
            ? insight.excluded + ' montant(s) exclu(s) : manquants, invalides ou autres devises'
            : 'Somme des capitaux initiaux de cette page, pas un solde restant'}/>
        <StatCard icon={Users} label="Bénéficiaires distincts" value={insight.beneficiaries}
          note="Sur les prêts affichés uniquement"/>
      </div>
      <div className="rounded-2xl border border-[#E6D6B6] bg-[#FFFCF7] p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#A4741E]" aria-hidden="true"/>
          <h3 className="font-serif text-base font-bold text-[#312210]">Capitaux initiaux par prêt</h3>
        </div>
        <p className="text-xs text-[#7A6545] mt-1">
          Comparaison descriptive des montants en EUR sur la page courante. Aucun solde ni intérêt déduit.
        </p>
        {!hasCents ? (
          <p role="status" className="text-sm text-[#846F50] mt-5">Aucun capital initial EUR exploitable sur cette page.</p>
        ) : (
          <div className="w-full h-[230px] mt-4" aria-label="Graphique des capitaux initiaux">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insight.chartData} layout="vertical" margin={{ top: 4, right: 24, left: 18, bottom: 4 }}>
                <defs>
                  <linearGradient id="ndCapitalGold" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#95651A"/><stop offset="100%" stopColor="#E6B64B"/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#EFE5D2" strokeDasharray="3 3" horizontal={false}/>
                <XAxis type="number" tick={{fill:'#715D3C',fontSize:11}} tickFormatter={euro}/>
                <YAxis type="category" dataKey="loanLabel" width={115} tick={{fill:'#634D30',fontSize:10}}/>
                <Tooltip formatter={(value) => [euro(Number(value)), 'Capital initial EUR']}
                  contentStyle={{backgroundColor:'#1C1712',borderColor:'#D4A441',color:'#FBF6EA',borderRadius:8}}/>
                <Bar dataKey="amount" fill="url(#ndCapitalGold)" radius={[0,6,6,0]} maxBarSize={24}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {insight.extraChartEntries > 0 && <p className="text-xs text-[#856A41] mt-2">
          Graphique limité à 8 prêts de la page ; {insight.extraChartEntries} autre(s) non représenté(s).
        </p>}
      </div>
    </section>
  );
}

export function LoanProjectionChart({ rows }) {
  if (!rows?.length) return null;
  const data = rows.map((row) => ({
    month: 'M' + row.month,
    interest: row.accumulatedInterestCents / 100
  }));
  return (
    <section className="rounded-2xl border border-[#E4D0A7] bg-[#FFFCF7] p-4 sm:p-5 mt-5" aria-label="Graphique de simulation des intérêts">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-[#A4741E]" aria-hidden="true"/>
        <h4 className="font-serif font-bold text-[#332512]">Cumul des intérêts hypothétiques</h4>
      </div>
      <p className="text-xs text-[#7D6544] mt-1">Projection indicative, calculée uniquement sur les hypothèses saisies. Aucun intérêt contractuel ou encaissé.</p>
      <div className="h-[235px] w-full mt-4" aria-label="Graphique des intérêts indicatifs par mois">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{top:8,right:12,left:2,bottom:3}}>
            <defs>
              <linearGradient id="ndProjectionGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E6B64B"/><stop offset="100%" stopColor="#95651A"/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#EFE5D2" strokeDasharray="3 3" vertical={false}/>
            <XAxis dataKey="month" tick={{fill:'#70593D',fontSize:11}}/>
            <YAxis tick={{fill:'#70593D',fontSize:11}} tickFormatter={(value)=>String(value)+' €'} width={56}/>
            <Tooltip formatter={(value)=>[euro(Number(value)), 'Intérêt théorique cumulé']}
              contentStyle={{backgroundColor:'#1C1712',borderColor:'#D4A441',color:'#FBF6EA',borderRadius:8}}/>
            <Bar dataKey="interest" fill="url(#ndProjectionGold)" radius={[4,4,0,0]} maxBarSize={32}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
