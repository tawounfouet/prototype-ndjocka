import React, { useState } from 'react';
import { X, Check } from 'lucide-react';

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const TITLES = {
  cotisation: 'Enregistrer une cotisation',
  epargne: 'Saisir une épargne',
  remboursement: 'Enregistrer un remboursement',
  presence: 'Saisir une présence / absence / retard'
};
const fieldStyle = 'w-full px-3 py-2.5 rounded-xl bg-white border border-[#A88B5F] text-sm font-semibold text-[#24190D] focus:outline-none focus:ring-2 focus:ring-[#A5741C]';
const labelStyle = 'block text-xs font-semibold text-[#4E3F2A] mb-1';

export function QuickActionModal({ modalType, onClose, onSubmit, members }) {
  const [memberId, setMemberId] = useState(members[0]?.id || '');
  const [month, setMonth] = useState('11');
  const [amount, setAmount] = useState('');
  const [mealAmount, setMealAmount] = useState('');
  const [presenceStatus, setPresenceStatus] = useState('');
  const [error, setError] = useState('');

  if (!modalType) return null;
  const isPresence = modalType === 'presence';
  const isCotisation = modalType === 'cotisation';

  const handleFormSubmit = (event) => {
    event.preventDefault();
    const selectedMember = members.find((item) => item.id === memberId);
    if (!selectedMember) { setError('Sélectionnez un membre.'); return; }
    if (isPresence) {
      if (!['present', 'absent', 'retard'].includes(presenceStatus)) {
        setError('Choisissez un statut unique : Présent, Absent ou Retard.');
        return;
      }
      onSubmit({ type: modalType, member: selectedMember.name, month: Number(month), presenceStatus, amount: 0 });
      onClose();
      return;
    }
    const numericAmount = Number(amount);
    const numericMeal = isCotisation ? Number(mealAmount) : 0;
    if (amount.trim() === '' || !Number.isFinite(numericAmount) || numericAmount <= 0 ||
        (isCotisation && (mealAmount.trim() === '' || !Number.isFinite(numericMeal) || numericMeal < 0))) {
      setError('Renseignez un montant positif et un repas supérieur ou égal à zéro.');
      return;
    }
    onSubmit({ type: modalType, member: selectedMember.name, amount: numericAmount, mealAmount: numericMeal, month: Number(month) });
    onClose();
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={TITLES[modalType] || 'Opération'} className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-black/70">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[#FCF8F0] border border-[#D4A441]/70 rounded-2xl shadow-2xl">
        <header className="px-5 py-4 bg-[#1B1611] text-[#F7E5B0] flex items-center justify-between gap-2">
          <h3 className="font-serif text-base font-bold">{TITLES[modalType]}</h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="p-1.5 rounded-lg hover:bg-white/10"><X className="w-5 h-5"/></button>
        </header>
        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          <p className="text-[12px] text-[#6D5939] bg-[#F6E8C7] border border-[#E6D19E] rounded-xl px-3 py-2">
            Simulation uniquement : aucune écriture comptable, sauvegarde durable ou notification n'est effectuée.
          </p>
          <div>
            <label htmlFor="operation-member" className={labelStyle}>Membre concerné</label>
            <select id="operation-member" required value={memberId} onChange={(e) => setMemberId(e.target.value)} className={fieldStyle}>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          {(isCotisation || isPresence) && (
            <div>
              <label htmlFor="operation-month" className={labelStyle}>Mois concerné</label>
              <select id="operation-month" value={month} onChange={(e) => setMonth(e.target.value)} className={fieldStyle}>
                {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </select>
            </div>
          )}
          {isPresence ? (
            <fieldset>
              <legend className={labelStyle}>Statut de présence (choix obligatoire)</legend>
              <div className="grid grid-cols-3 gap-2">
                {[['present','Présent'],['absent','Absent'],['retard','Retard']].map(([value,label]) => (
                  <label key={value} className={'flex items-center justify-center gap-2 border rounded-xl px-2 py-3 text-sm cursor-pointer ' + (presenceStatus === value ? 'bg-[#F0D8A5] border-[#9D6D17] text-[#24190D]' : 'bg-white border-[#D5BE94] text-[#49351A]')}>
                    <input type="radio" name="presenceStatus" value={value} checked={presenceStatus === value} onChange={(e) => setPresenceStatus(e.target.value)} required />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <p className="text-[11px] text-[#6D5939] mt-2">Aucune sanction ne sera calculée automatiquement.</p>
            </fieldset>
          ) : (
            <>
              <div>
                <label htmlFor="operation-amount" className={labelStyle}>
                  {isCotisation ? 'Montant de la cotisation' : modalType === 'epargne' ? "Montant de l'épargne" : 'Montant du remboursement'} (€)
                </label>
                <input id="operation-amount" type="number" step="0.01" min="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className={fieldStyle} />
              </div>
              {isCotisation && (
                <div>
                  <label htmlFor="operation-meal" className={labelStyle}>Montant du repas (€)</label>
                  <input id="operation-meal" type="number" step="0.01" min="0" required value={mealAmount} onChange={(e) => setMealAmount(e.target.value)} className={fieldStyle} />
                  <p className="text-[11px] text-[#6D5939] mt-1">Le repas reste distinct de la cotisation. Sa comptabilisation est à confirmer.</p>
                </div>
              )}
            </>
          )}
          {error && <p role="alert" className="rounded-lg bg-[#FDE2E1] text-[#9F2924] p-2 text-sm">{error}</p>}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#6B5A42] hover:bg-[#EFE5D2]">Annuler</button>
            <button type="submit" className="px-4 py-2.5 rounded-xl gold-pill-active text-[#1B1408] text-sm font-bold inline-flex gap-2 items-center"><Check className="w-4 h-4"/> Valider la simulation</button>
          </div>
        </form>
      </div>
    </div>
  );
}
