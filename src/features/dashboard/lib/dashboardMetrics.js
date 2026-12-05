/** Exact-cent arithmetic for the 2026 Excel observation, not certified finance. */
const fmt = new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});

export function euroCents(value) {
  const match=String(value ?? '').match(/^([0-9]+)(?:\.([0-9]{1,2}))?$/);
  if (!match) return null;
  const cents=Number(match[1])*100+Number(((match[2]||'')+'00').slice(0,2));
  return Number.isSafeInteger(cents) ? cents : null;
}
export function rawCents(value) {
  if (!/^[0-9]+$/.test(String(value ?? ''))) return null;
  const n=Number(value);
  return Number.isSafeInteger(n) ? n : null;
}
export const money = cents => cents===null ? 'Non calculable' : fmt.format(cents/100);

export function sourceMonth(value) {
  const match=String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const y=Number(match[1]),m=Number(match[2]),d=Number(match[3]);
  if (y < 1900 || y>2100 || m < 1 || m > 12 || d<1 || d>31) return null;
  const date=new Date(Date.UTC(y,m-1,d));
  return date.getUTCFullYear()===y && date.getUTCMonth()===m-1 &&
    date.getUTCDate()===d ? {year:y,month:m} : null;
}
const isInScope = (date, scope) => {
  const parts=sourceMonth(date);
  if (!parts || parts.year!==Number(scope.year)) return false;
  if (scope.mode==='all') return true;
  return scope.mode==='month' ? parts.month===Number(scope.month)
    : scope.mode==='ytd' ? parts.month<=Number(scope.month) : false;
};
export function getSourceYears(source) {
  const years=new Set();
  for (const loan of source.loans ?? []) {
    const p=sourceMonth(loan.source_loan_on);
    if (p) years.add(p.year);
  }
  for (const repayment of source.repayments ?? []) {
    const p=sourceMonth(repayment.source_paid_on);
    if (p) years.add(p.year);
  }
  return [...years].sort((a,b)=>a-b);
}
export function getLatestMonth(source, year) {
  const months=[
    ...(source.loans??[]).map(row=>sourceMonth(row.source_loan_on)),
    ...(source.repayments??[]).map(row=>sourceMonth(row.source_paid_on))
  ].filter(x=>x && x.year===Number(year)).map(x=>x.month);
  return months.length ? Math.max(...months) : 1;
}
function sumSafe(items, selector) {
  let total=0;
  for (const item of items) {
    const amount=selector(item);
    if (amount===null || !Number.isSafeInteger(total+amount)) throw new Error('Montant source invalide');
    total+=amount;
  }
  return total;
}
/** Enforce source status and uniqueness. Never silently drop malformed rows. */
export function buildDashboardMetrics(source,{year,mode='all',month=0}) {
  if (!Number.isSafeInteger(Number(year)) || !['all','month','ytd'].includes(mode) ||
      (mode!=='all' && (!Number.isInteger(Number(month))||Number(month)<1||Number(month)>12)))
    throw new Error('Période source invalide');
  const loans=source.loans??[], repayments=source.repayments??[];
  if (!Number.isSafeInteger(source.memberCount) || source.memberCount<1)
    throw new Error('Nombre de fiches membres invalide');
  if (loans.some(l=>l.source_kind!=='historical' || l.currency_code!=='EUR' ||
       !['OUVERT','SOLDÉ'].includes(l.source_status) || !sourceMonth(l.source_loan_on)))
    throw new Error('Prêt source invalide ou non historique');
  if (repayments.some(r=>r.source_kind!=='historical' || !sourceMonth(r.source_paid_on)))
    throw new Error('Remboursement source invalide');
  const loanRefs=new Set(loans.map(l=>l.loan_ref));
  if (loans.length!==loanRefs.size || new Set(repayments.map(r=>r.repayment_ref)).size!==repayments.length ||
      repayments.some(r=>!loanRefs.has(r.loan_ref)))
    throw new Error('Liens ou références source incohérents');

  const scope={year:Number(year),mode,month:Number(month)};
  const periodLoans=loans.filter(l=>isInScope(l.source_loan_on,scope));
  const periodPayments=repayments.filter(r=>isInScope(r.source_paid_on,scope));
  const initial=sumSafe(periodLoans,l=>euroCents(l.principal_initial));
  const repaid=sumSafe(periodPayments,r=>euroCents(r.principal_amount));
  // These are current-file snapshots, never a reconstructed balance/status at month end.
  const snapshot=mode==='all';
  const open=snapshot?periodLoans.filter(l=>l.source_status==='OUVERT').length:null;
  const settled=snapshot?periodLoans.filter(l=>l.source_status==='SOLDÉ').length:null;
  const displayedBalance=snapshot
    ?sumSafe(periodLoans,l=>rawCents(l.source_balance_control_cents)):null;

  const latest=[...periodPayments].sort((a,b)=>
    String(b.source_paid_on).localeCompare(String(a.source_paid_on)) ||
    String(b.repayment_ref).localeCompare(String(a.repayment_ref))
  ).slice(0,7);
  const recentOperations=latest.map(row=>({
    id:row.repayment_ref,
    date:row.source_paid_on,
    type:'remboursement',
    label:row.repayment_ref+' · Prêt '+row.loan_ref,
    member:row.member_ref,
    amountDisplay:money(euroCents(row.principal_amount)),
    status:'Saisie Excel',
    statusTone:'amber'
  }));
  const counts={members:source.memberCount,loans:periodLoans.length,repayments:periodPayments.length,
    initial,repaid,open,settled,displayedBalance};
  const distribution=snapshot ? [
    {name:'OUVERT (statut Excel)',percent:periodLoans.length?Math.round(open*100/periodLoans.length):0,
      valueText:open+' prêt(s)',color:'#C6922C'},
    {name:'SOLDÉ (statut Excel)',percent:periodLoans.length?Math.round(settled*100/periodLoans.length):0,
      valueText:settled+' prêt(s)',color:'#69451A'}
  ] : [];
  const anomalies=(source.issues??[]).map(row=>({
    code:row.issue_code,loanRef:row.loan_ref,deltaCents:rawCents(row.delta_cents),
    status:row.review_status
  })).map(x=>({...x,deltaText:x.deltaCents===null?'Écart non calculable':money(x.deltaCents)}));

  return {scope,counts,distribution,recentOperations,anomalies,snapshot};
}
