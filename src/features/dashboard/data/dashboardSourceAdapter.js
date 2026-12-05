import { Coins, Wallet, HandCoins, TrendingUp, Receipt, Users, Hourglass, PiggyBank } from 'lucide-react';
import { buildDashboardMetrics, money } from '../lib/dashboardMetrics';

const empty = 'Non calculable sur cette période';
/** Map Excel-only aggregates to the eight existing premium visual cards. */
export function mapSourceDashboard(source, scope) {
  const result=buildDashboardMetrics(source,scope);
  const {counts,snapshot}=result;
  const scopeText=snapshot?'Source Excel 2026 - non certifiée':'Flux saisis sur la période - non certifiés';
  const kpis=[
    {icon:Users,label:'Membres enregistrés',value:String(counts.members),help:'Référentiel global - fiches, pas membres actifs'},
    {icon:HandCoins,label:'Prêts inscrits (Excel)',value:String(counts.loans),help:'Mois du prêt inscrit - aucun octroi certifié'},
    {icon:Wallet,label:'Capital initial inscrit',value:money(counts.initial),help:'Source Excel, capital non décaissé contractuellement'},
    {icon:Receipt,label:'Remboursements saisis',value:String(counts.repayments),help:'Mouvements de principal inscrits, pas reçus bancaires'},
    {icon:Coins,label:'Principal remboursé inscrit',value:money(counts.repaid),help:'Montants source uniquement, pas intérêts encaissés'},
    {icon:TrendingUp,label:'Prêts OUVERT (Excel)',value:snapshot?String(counts.open):empty,help:snapshot?'Statut du fichier non certifié':'Statut non historisé à la période'},
    {icon:PiggyBank,label:'Prêts SOLDÉ (Excel)',value:snapshot?String(counts.settled):empty,help:snapshot?'Statut du fichier non certifié':'Statut non historisé à la période'},
    {icon:Hourglass,label:'Reste affiché (Excel)',value:snapshot?money(counts.displayedBalance):empty,help:snapshot?'Reste source non certifié, HIST-001 à vérifier':'Aucun encours historique reconstitué'}
  ];
  return {...result,kpis,scopeText};
}
