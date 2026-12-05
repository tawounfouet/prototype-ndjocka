import React, { useEffect, useMemo, useState } from 'react';
import { HandCoins, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DashboardLayout, DASHBOARD_MONTHS } from './DashboardLayout';
import { fetchDashboardSource } from './data/dashboardRepository';
import { mapSourceDashboard } from './data/dashboardSourceAdapter';
import { getLatestMonth, getSourceYears } from './lib/dashboardMetrics';

/** Hosted dashboard: same original premium UI, private Excel 2026 source under RLS. */
export function HistoricalExcelDashboard({
  onOpenLoans, onOpenMembers, supabaseClient = supabase
}) {
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [year, setYear] = useState('2026');
  const [mode, setMode] = useState('all');
  const [month, setMonth] = useState('0');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setSource(null);
    fetchDashboardSource(supabaseClient).then(
      data => {
        if (!active) return;
        setSource(data);
        const years=getSourceYears(data);
        if (!years.includes(Number(year)) && years.length) setYear(String(years[0]));
      },
      () => {
        if (!active) return;
        setError('Données Excel indisponibles ou accès administrateur non autorisé.');
        setSource(null);
      }
    ).finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
    // Refresh should never silently substitute fixtures for missing source data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseClient,refresh]);

  const result=useMemo(() => {
    if (!source) return {view:null,invalid:null};
    try {
      return {view:mapSourceDashboard(source,{year:Number(year),mode,month:Number(month)}),invalid:null};
    } catch {
      return {view:null,invalid:'Impossible de consolider les données ou les périodes de la source Excel.'};
    }
  },[source,year,mode,month]);

  const years=source ? getSourceYears(source) : [Number(year)];
  const scopeDescription=mode==='all' ? 'Toutes les données de l’exercice'
    : mode==='month' ? 'Mois du prêt ou du remboursement inscrit'
    : 'Flux inscrits jusqu’au mois sélectionné, sans solde historique certifié';

  const handleMode=(next) => {
    setMode(next);
    if (next==='all') setMonth('0');
    else if (month==='0') setMonth(String(source?getLatestMonth(source,year):1));
  };
  const filters={
    year,yearLabel:year,mode,month,
    onYearChange:(value)=>{setYear(value);if(mode!=='all')setMonth(String(source?getLatestMonth(source,value):1));},
    onModeChange:handleMode,
    onMonthChange:(value)=>{
      setMonth(value);
      if (value==='0') setMode('all');
      else if (mode==='all') setMode('month');
    },
    subtitle:'Données du classeur Excel 2026 - indicateurs de source, non certifiés',
    years:years.map(v=>({value:String(v),label:String(v)})),
    modes:[
      {value:'all',label:'Année entière (source Excel)'},
      {value:'month',label:'Mois inscrit dans la source'},
      {value:'ytd',label:'Flux cumulés (source Excel)'}
    ],
    months:[
      {value:'0',label:'Toutes les périodes'},
      ...DASHBOARD_MONTHS.map((label,index)=>({value:String(index+1),label}))
    ],
    note:scopeDescription+'. Les prêts et remboursements sont des lignes source. '+
      'Les statuts et soldes affichés Excel ne peuvent pas être reconstitués à une date passée.'
  };
  const view=result.view;
  return <DashboardLayout
    sourceKind="excel_2026"
    filters={filters}
    kpis={view?.kpis ?? []}
    provenanceLabel="Source Excel 2026 - non certifiée"
    distributionTitle="Répartition des prêts"
    distributionNote={mode==='all'
      ? 'Par statuts OUVERT et SOLDÉ du fichier, sans conclusion juridique'
      : 'Statuts source non historisés : répartition temporelle indisponible'}
    distribution={view?.distribution ?? []}
    schedules={[
      {title:'Bénéficiaires de la tontine',note:'Source métier non reliée',placeholder:'À renseigner'},
      {title:'Hôtes des réunions',note:'Source métier non reliée',placeholder:'À renseigner'}
    ]}
    operations={view?.recentOperations ?? []}
    quickActions={[
      {label:'Consulter les prêts',icon:HandCoins,action:onOpenLoans,primary:true},
      {label:'Consulter les membres',icon:Users,action:onOpenMembers}
    ]}
    anomalies={view?.anomalies ?? []}
    loading={loading}
    error={error || result.invalid}
    onRefresh={()=>setRefresh(x=>x+1)}
    footerNote="Lecture seule : montants et statuts issus du classeur, sans certification comptable. Tontine et réunions ne disposent pas encore de données validées."
  />;
}
