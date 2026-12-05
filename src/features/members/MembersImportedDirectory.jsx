import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookUser, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { supabase, isLocalRecette } from '../../lib/supabase';
import { LoanDataOrigin } from '../loans/components/LoanVisuals';
import { listAdminMembers, classifyLoanDataError } from '../loans/api/loansRepository';

export function MembersImportedDirectory() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let current = true;
    async function load() {
      if (!supabase) {
        if (current) { setError('Projet Supabase non configuré.'); setLoading(false); }
        return;
      }
      setLoading(true);
      setError('');
      // Every read is guarded by server-side RLS (active admin role only).
      try {
        const data = await listAdminMembers(supabase, { purpose: 'directory' });
        if (!current) return;
        setMembers(data);
      } catch (requestError) {
        if (!current) return;
        setError(classifyLoanDataError(requestError).message);
        setMembers([]);
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => { current = false; };
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('fr-FR');
    if (!term) return members;
    return members.filter((member) =>
      [member.member_ref, member.first_name, member.last_name, member.association_function,
       member.email, member.city, member.phone_raw].some((value) =>
        String(value || '').toLocaleLowerCase('fr-FR').includes(term)
      )
    );
  }, [members, search]);

  return (
    <section className="space-y-4" aria-label="Annuaire des membres importés">
      <LoanDataOrigin local={isLocalRecette}/>
      <div className="bg-[#FDFBF6] rounded-xl border border-[#E4D3B2] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap gap-3 justify-between items-start">
          <div className="flex gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#E9D1A1] text-[#715017] grid place-items-center">
              <BookUser className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg text-[#21180E]">{isLocalRecette ? 'Annuaire NDJOCKA - recette locale' : 'Annuaire NDJOCKA 2026'}</h2>
              <p className="text-xs text-[#706044] mt-1">
                {isLocalRecette
                  ? 'Trois fiches synthétiques persistées dans Supabase local. Lecture seule.'
                  : 'Source : classeur de gestion, onglet « Liste des membres ». Référentiel Supabase, lecture seule.'}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setRefreshKey((key) => key + 1)}
            className="rounded-lg border border-[#D2B47C] bg-white hover:bg-[#F9F1DF] px-3 py-2 text-xs font-semibold text-[#715017] inline-flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5" /> Actualiser
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 justify-between">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#5D4826] bg-[#F6E8CA] border border-[#E7D5B4] rounded-lg px-3 py-2">
            <ShieldCheck className="w-4 h-4" />
            Consultation réservée aux administrateurs actifs
          </div>
          <span className="text-xs text-[#715C3B]" aria-live="polite">
            {loading ? 'Chargement...' : filtered.length + ' / ' + members.length + ' fiches'}
          </span>
        </div>

        <label className="relative block mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#917B55]" />
          <span className="sr-only">Rechercher dans les membres importés</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher par nom, référence, fonction ou ville"
            className="w-full bg-white border border-[#D7C39F] rounded-xl py-2.5 pr-3 pl-10 text-sm text-[#291E12] focus:outline-none focus:ring-2 focus:ring-[#C59A49]"/>
        </label>
      </div>

      {error && <div role="alert" className="rounded-xl border border-[#F0C3AC] bg-[#FFF1E7] text-[#823E21] px-4 py-3 flex items-start gap-2 text-sm"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5"/>{error}</div>}
      {loading ? (
        <div role="status" className="bg-[#FDFBF6] rounded-xl border border-[#E4D3B2] p-8 text-center text-sm text-[#776347]">Chargement sécurisé des membres...</div>
      ) : !error && (
        <div className="bg-[#FDFBF6] rounded-xl border border-[#E4D3B2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-[790px] w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F0E4CF] text-[#4C3D28] text-xs">
                <tr>
                  <th scope="col" className="px-4 py-3">Référence</th>
                  <th scope="col" className="px-4 py-3">Membre</th>
                  <th scope="col" className="px-4 py-3">Fonction</th>
                  <th scope="col" className="px-4 py-3">Contact</th>
                  <th scope="col" className="px-4 py-3">Ville</th>
                  <th scope="col" className="px-4 py-3">Adhésion</th>
                  <th scope="col" className="px-4 py-3">Fiche</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE4D3]">
                {filtered.map((m) => (
                  <tr key={m.member_ref} className="hover:bg-[#FAF5EA] text-[#302416]">
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{m.member_ref}</td>
                    <td className="px-4 py-3 font-semibold">{[m.first_name, m.last_name].filter(Boolean).join(' ') || 'Nom à compléter'}</td>
                    <td className="px-4 py-3">{m.association_function || 'Non renseignée'}</td>
                    <td className="px-4 py-3">
                      <div>{m.phone_raw || 'Téléphone non renseigné'}</div>
                      <div className="text-xs text-[#786449]">{m.email || 'E-mail non renseigné'}</div>
                    </td>
                    <td className="px-4 py-3">{m.city || 'Non renseignée'}</td>
                    <td className="px-4 py-3 tabular-nums">{m.joined_year ?? 'À confirmer'}</td>
                    <td className="px-4 py-3">{m.profile_complete_source === true ? 'Complète (source)' : 'À vérifier'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <p className="py-8 px-4 text-center text-[#7D6A4E] text-sm">Aucun membre ne correspond à la recherche.</p>
          )}
        </div>
      )}
      <p className="text-xs text-[#6C583A] px-1 leading-relaxed">
        {isLocalRecette
          ? 'Jeu synthétique de recette : aucun adhérent réel et aucun paiement.'
          : 'Les montants importés sont des valeurs de référence, pas des paiements encaissés. Ils ne sont pas inclus dans les KPI ou les opérations simulées.'}
        Aucune fiche n'attribue automatiquement un compte Supabase Auth. Les codes d'accès aux immeubles sont exclus.
      </p>
    </section>
  );
}
