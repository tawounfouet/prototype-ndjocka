import React, { useMemo, useState } from 'react';
import { Coins, Wallet, HandCoins, TrendingUp, Receipt, Users, Hourglass, Plus, PiggyBank, RefreshCw, ClipboardCheck } from 'lucide-react';
import { REPARTITION_DATA } from '../../data/demoData';
import { formatEuro } from '../../shared/lib/money';
import { DASHBOARD_MONTHS, DashboardLayout } from './DashboardLayout';
const YEARS = Array.from({length: 11}, (_, i) => 'FY' + String(25 + i));

/** Demo FY/MTD/YTD applies only to local fixtures, never to the hosted Excel source. */
export function filterDemoOperations(operations, year, mode, month) {
  return operations.filter((op) => {
    const operationYear = op.demoFY || 'FY26';
    const operationMonth = Number(op.demoMonth || 11);
    return operationYear === year &&
      (mode === 'MTD' ? operationMonth === Number(month) : operationMonth <= Number(month));
  });
}

export function DashboardOverview({operations, onOpenModal, onCreateLoan}) {
  const [year, setYear] = useState('FY26');
  const [mode, setMode] = useState('YTD');
  const [month, setMonth] = useState('11');
  const demo = useMemo(() => filterDemoOperations(operations, year, mode, month),
    [operations,year,mode,month]);
  const sumDemo = (type) => demo.filter(op => op.type===type)
    .reduce((sum, op)=>sum+(Number(op.amount)||0),0);
  const kpis=[
    {icon:Coins,label:'Cotisations cumulées à date',value:formatEuro(sumDemo('cotisation')),help:'Somme des cotisations de démonstration'},
    {icon:PiggyBank,label:"Valeur totale de l'épargne",value:formatEuro(sumDemo('epargne')),help:'Opérations de démonstration, solde non défini'},
    {icon:HandCoins,label:'Prêts accordés',value:formatEuro(sumDemo('pret')),help:'Ratio non remboursé : à définir'},
    {icon:TrendingUp,label:'Intérêts perçus / prévus en décembre',value:'À définir',help:'Calculs et référence de décembre à confirmer'},
    {icon:Receipt,label:'Remboursements effectués',value:formatEuro(sumDemo('remboursement')),help:'Somme des remboursements de démonstration'},
    {icon:Users,label:'Membres actifs',value:'À définir',help:'Règles de statut à confirmer'},
    {icon:Wallet,label:'Prêts actifs',value:'À définir',help:'Règles de clôture à confirmer'},
    {icon:Hourglass,label:'Nombre total de retards',value:'À définir',help:'Périmètre des retards à confirmer'}
  ];
  const quickActions=[
    {label:'Nouveau prêt',icon:Plus,action:onCreateLoan,primary:true},
    {label:'Enregistrer une cotisation',icon:Coins,action:()=>onOpenModal('cotisation')},
    {label:'Saisir une épargne',icon:PiggyBank,action:()=>onOpenModal('epargne')},
    {label:'Enregistrer un remboursement',icon:RefreshCw,action:()=>onOpenModal('remboursement')},
    {label:'Saisir une présence / absence / retard',icon:ClipboardCheck,action:()=>onOpenModal('presence')}
  ];
  return <DashboardLayout
    filters={{
      year, yearLabel:year, mode, month, onYearChange:setYear,
      onModeChange:setMode,onMonthChange:setMonth,
      subtitle:'Filtres exploratoires - définitions FY et MTD/YTD à valider',
      years:YEARS.map(value=>({value,label:value})),
      modes:[{value:'MTD',label:'Périodique (MTD)'},{value:'YTD',label:'Cumulée (YTD)'}],
      months:DASHBOARD_MONTHS.map((label,index)=>({value:String(index+1),label})),
      note:`${year} · ${mode==='MTD'?'Périodique':'Cumulée'} · ${DASHBOARD_MONTHS[Number(month)-1]}.
        Les calculs affichés sont uniquement des simulations sur les opérations fictives présentes.
        La signification comptable de chaque KPI reste à valider.`
    }}
    kpis={kpis}
    distribution={REPARTITION_DATA.map(fund=>({...fund,valueText:formatEuro(fund.value)}))}
    distributionTitle="Répartition des fonds"
    distributionNote="Illustration fictive, non filtrée - ventilation à confirmer"
    schedules={[
      {title:'Bénéficiaires de la tontine',note:'Attributions mensuelles à confirmer'},
      {title:'Hôtes des réunions',note:'Lieu et hôte de réunion non renseignés'}
    ]}
    operations={operations}
    quickActions={quickActions}
    provenanceLabel="Données de démonstration"
    footerNote="Données fictives non persistées. Les bénéficiaires et les hôtes n'ont pas encore été attribués. La validation des règles métier reste nécessaire."
  />;
}
