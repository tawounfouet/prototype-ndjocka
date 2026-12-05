import React from 'react';
import { ArrowUpRight, Coins, Plus, Smartphone } from 'lucide-react';

/**
 * Navigation secondaire du prototype, sans données inventées.
 * Les actions déclenchent les parcours existants et la carte membre ouvre
 * uniquement un aperçu public, jamais une session authentifiée.
 */
export function SidebarUtilities({ onCreateLoan, onRecordContribution, allowDemo = false }) {
  return (
    <div className="shrink-0 relative z-10 px-3 pb-4 space-y-3">
      <section className="border-t border-[#D4A441]/20 pt-3">
        <p className="px-1 mb-2 text-[10px] font-bold tracking-[0.16em] text-[#D4AF69] uppercase">
          Accès rapides
        </p>
        <div className="grid gap-1.5">
          <button
            type="button"
            onClick={onCreateLoan}
            className="w-full flex items-center gap-2.5 rounded-lg border border-[#D4A441]/50 bg-[#D4A441]/15 px-3 py-2.5 text-left text-xs font-semibold text-[#FBE7AB] hover:bg-[#D4A441]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7D77B]"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Préparer un dossier
          </button>
          {allowDemo && <button
            type="button"
            onClick={onRecordContribution}
            className="w-full flex items-center gap-2.5 rounded-lg border border-[#D4A441]/20 bg-white/5 px-3 py-2.5 text-left text-xs font-medium text-[#E9DFC9] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7D77B]"
          >
            <Coins className="h-4 w-4 shrink-0 text-[#D4A441]" />
            Enregistrer une cotisation
          </button>}}}
        </div>
      </section>

      {allowDemo && <a
        href="/?espace=membre"
        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-[#E8DCC4] hover:bg-[#D4A441]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7D77B]"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-[#D4A441]" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold">Espace membre</span>
          <span className="block text-[10px] text-[#B9A889]">Voir la maquette</span>
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#BFA46F]" />
      </a>}

      <div className="border-t border-[#D4A441]/20 pt-3 px-1">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#DDBB72]" aria-hidden="true" />
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#E1C17C]">
            Prototype hybride
          </span>
        </div>
        <p className="mt-1 text-[10px] leading-relaxed text-[#AFA087]">
          Annuaire réel protégé. Prêts en consultation et simulation sans sauvegarde.
        </p>
      </div>
    </div>
  );
}
