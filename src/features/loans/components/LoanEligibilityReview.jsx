import { AlertTriangle, ClipboardCheck, ShieldAlert } from 'lucide-react';

/**
 * Business qualification worksheet (LOAN-DEC-06/07/08/11/15).
 * Entries are NOT proofs, approvals, or persisted facts.
 * Changing these fields never changes RLS rights or loan eligibility.
 */
export const LOAN_REVIEW_FIELDS = [
  {
    key: 'membershipEvidence',
    title: "Ancienneté et adhésion effective",
    decision: 'LOAN-DEC-07',
    evidence: "Date d'adhésion exacte, statut d'adhésion et éventuelle dérogation.",
    options: [
      ['unknown', 'À confirmer'],
      ['declared', 'Justificatif déclaré disponible, non vérifié'],
      ['missing', 'Justificatif manquant']
    ]
  },
  {
    key: 'tontineHistory',
    title: 'Tontine déjà perçue',
    decision: 'LOAN-DEC-08',
    evidence: 'Registre des bénéficiaires et date de perception éventuelle.',
    options: [
      ['unknown', 'À confirmer'],
      ['yes', 'Déjà perçue (déclaration)'],
      ['no', 'Non perçue (déclaration)']
    ]
  },
  {
    key: 'guarantorEvidence',
    title: 'Situation du garant',
    decision: 'LOAN-DEC-08',
    evidence: 'Désignation et engagement du garant si requis par la règle validée.',
    options: [
      ['unknown', 'À confirmer'],
      ['declared', 'Justificatif déclaré disponible, non vérifié'],
      ['missing', 'Justificatif manquant']
    ]
  },
  {
    key: 'guaranteeCapacity',
    title: 'Cagnotte et garanties déjà engagées',
    decision: 'LOAN-DEC-08',
    evidence: "Montant de référence, total des engagements et plafond d'un garant.",
    options: [
      ['unknown', 'À confirmer'],
      ['declared', 'Données déclarées disponibles, non rapprochées'],
      ['missing', 'Calcul impossible avec les pièces disponibles']
    ]
  },
  {
    key: 'rulesVersion',
    title: 'Règlement et autorité d’approbation',
    decision: 'LOAN-DEC-06 / 15',
    evidence: "Version du règlement, date d'effet, décideur habilité et preuve de décision.",
    options: [
      ['unknown', 'À confirmer'],
      ['declared', 'Document déclaré disponible, non approuvé ici'],
      ['missing', 'Version ou décideur non documenté']
    ]
  }
];

export function createEmptyLoanReview() {
  return Object.fromEntries(LOAN_REVIEW_FIELDS.map((field) => [field.key, 'unknown']));
}

export function countDeclaredLoanReviewFields(review) {
  return LOAN_REVIEW_FIELDS.filter((field) => (review?.[field.key] || 'unknown') !== 'unknown').length;
}

export function LoanEligibilityReview({ review, onChange, compact = false }) {
  const count = countDeclaredLoanReviewFields(review);
  return (
    <section className="rounded-2xl border border-[#DFCAA4] bg-[#FAF5EA] p-4 sm:p-5 space-y-3"
      aria-label="Qualification métier non validée">
      <div className="flex items-start gap-3">
        {compact
          ? <ShieldAlert className="shrink-0 h-5 w-5 text-[#926722]"/>
          : <ClipboardCheck className="shrink-0 h-5 w-5 text-[#926722]"/>}
        <div>
          <h4 className="font-serif font-bold text-[#3A2915]">
            Qualification métier - à confirmer
          </h4>
          <p className="mt-1 text-xs text-[#785F3B]">
            {count} / {LOAN_REVIEW_FIELDS.length} point(s) renseigné(s) à titre déclaratif.
            Aucune pièce n'est téléversée, contrôlée ni enregistrée.
          </p>
        </div>
      </div>
      {compact ? (
        <dl className="grid gap-2 sm:grid-cols-2 text-sm">
          {LOAN_REVIEW_FIELDS.map((field) => {
            const selected = field.options.find(([code]) => code === (review?.[field.key] || 'unknown'));
            return (
              <div key={field.key} className="border border-[#E8DABB] rounded-lg p-2.5 bg-white/70">
                <dt className="text-xs text-[#786246]">{field.title}</dt>
                <dd className="mt-1 font-semibold text-[#4E3417]">{selected?.[1] || 'À confirmer'}</dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LOAN_REVIEW_FIELDS.map((field) => (
            <label key={field.key} className="rounded-xl border border-[#E8DABB] bg-white/70 p-3 block">
              <span className="text-sm font-bold text-[#3B2A17] block">{field.title}</span>
              <span className="block text-xs text-[#816846] mt-1">
                Preuve attendue : {field.evidence}
              </span>
              <select
                className="w-full rounded-lg border border-[#D7C39F] bg-white mt-3 px-3 py-2 text-sm text-[#442C12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78833]"
                value={review?.[field.key] || 'unknown'}
                onChange={(event) => onChange(field.key, event.target.value)}
                aria-label={field.title}
              >
                {field.options.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
              <span className="block text-[11px] text-[#92754D] mt-2">
                Référence : {field.decision}
              </span>
            </label>
          ))}
        </div>
      )}
      <p className="flex items-start gap-2 rounded-lg border border-[#E9CC96] bg-[#FFF1D8] p-3 text-xs text-[#84551E]">
        <AlertTriangle className="shrink-0 w-4 h-4"/>
        <span>
          Les règles d'ancienneté (2 ans), de garant et de plafond (1x / 12x)
          restent en attente d'arbitrage. Même un dossier entièrement renseigné
          ne devient ni éligible, ni approuvé, ni décaissé.
        </span>
      </p>
    </section>
  );
}
