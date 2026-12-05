import React, { useState, useMemo } from 'react';
import { Users, Coins, HandCoins, RefreshCw, Bell, ChevronDown, Hourglass, Plus, X, Menu, Search } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { INITIAL_CAISSE_DATA, REPARTITION_DATA, SIDEBAR_ITEMS } from "../../data/demoData";
import { formatEuro } from "../../shared/lib/money";
import { NdjockaLogo } from "../../shared/ui/NdjockaLogo";
import { SidebarUtilities } from "./SidebarUtilities";
import { OperationIcon } from "../../shared/ui/OperationIcon";
import { LoansWorkspace } from "../loans/LoansWorkspace";
import { MembersModule } from "../members/MembersModule";
import { MembersImportedDirectory } from "../members/MembersImportedDirectory";
import { SettingsModule } from "../settings/SettingsModule";
import { CustomCaisseTooltip } from "./CustomCaisseTooltip";
import { DashboardOverview } from './DashboardOverview';
import { HistoricalExcelDashboard } from './HistoricalExcelDashboard';
import { isLocalRecette } from '../../lib/supabase';

const AdminDashboardView = ({
  operations,
  members,
  onAddMember,
  onUpdateMember,
  onCreateLoan,
  onOpenModal,
  activeTab,
  setActiveTab,
  onSignOut,
  authenticatedEmail,
  compact = false
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profilePanel, setProfilePanel] = useState(null);
  const [memberMode, setMemberMode] = useState('source');
  const [createLoanKey, setCreateLoanKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Calculs dynamiques si de nouvelles opérations sont ajoutées
  const totalCotisations = useMemo(() => {
    const extra = operations
      .filter((op) => op.id > 4 && op.type === 'cotisation')
      .reduce((acc, op) => acc + op.amount, 0);
    return 250000 + extra;
  }, [operations]);

  const totalPretsCount = useMemo(() => {
    const extra = operations.filter((op) => op.id > 4 && op.type === 'pret').length;
    return 43 + extra;
  }, [operations]);

  const totalPretsMontant = useMemo(() => {
    const extra = operations
      .filter((op) => op.id > 4 && op.type === 'pret')
      .reduce((acc, op) => acc + op.amount, 0);
    return 128000 + extra;
  }, [operations]);

  const kpis = [
    {
      icon: Users,
      value: '23',
      label: 'Membres actifs',
      sub: null
    },
    {
      icon: Coins,
      value: formatEuro(totalCotisations),
      label: 'Cotisations cumulées',
      sub: null
    },
    {
      icon: HandCoins,
      value: String(totalPretsCount),
      label: 'Prêts en cours',
      sub: `Montant : ${formatEuro(totalPretsMontant)}`
    },
    {
      icon: Hourglass,
      value: '10',
      label: 'Retards à régulariser',
      sub: null
    },
    {
      icon: Users,
      value: '21 000 €',
      label: 'Cagnotte disponible',
      sub: null
    }
  ];

  const getStatusBadgeStyle = (tone) => {
    if (tone === 'green') {
      return 'bg-[#DCF5E3] text-[#1D7A3C] border border-[#B5E7C4]';
    }
    if (tone === 'amber') {
      return 'bg-[#F9EBC8] text-[#8E6214] border border-[#EBD296]';
    }
    return 'bg-[#FDE2E1] text-[#B92B27] border border-[#F5BDBA]';
  };

  const openLoanCreator = () => {
    setCreateLoanKey((key) => key + 1);
    setActiveTab('prets');
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto overscroll-contain bg-gradient-to-b from-[#17130F] via-[#1C1712] to-[#120E0A] text-[#E9DFC9] custom-scrollbar">
      {/* Logo Header */}
      <div className="px-4 pt-5 pb-4 flex items-center gap-2 border-b border-[#D4A441]/15">
        <NdjockaLogo size="sm" showPalmLeft={true} />
        <div className="leading-tight min-w-0">
          <div className="text-[9px] tracking-[0.14em] text-[#E6C26E] font-medium uppercase truncate">
            LES AMIS DU
          </div>
          <div className="font-serif text-[16px] font-bold tracking-wide text-gold-gradient truncate">
            NDJOCKA
          </div>
          <div className="text-[10px] italic text-[#C5B493] -mt-0.5 truncate">
            Gestion de tontine
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigation principale" className="shrink-0 px-2.5 py-3 space-y-1 relative z-10">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 text-left ${
                isActive
                  ? 'gold-pill-active text-[#1B1408] font-semibold shadow-md'
                  : 'text-[#DCD0B8] hover:bg-[#D4A441]/10 hover:text-[#F8DE8D]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#231909]' : 'text-[#D4A441]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <SidebarUtilities
        allowDemo={isLocalRecette}
        onCreateLoan={openLoanCreator}
        onRecordContribution={() => {
          onOpenModal('cotisation');
          setMobileMenuOpen(false);
        }}
      />
    </div>
  );

  return (
    <div
      className="w-full min-h-screen bg-[#EFE7D8] overflow-x-clip flex relative"
    >
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block sticky top-0 self-start h-screen w-[225px] shrink-0 border-r border-[#C99A3B]/25">
        {renderSidebarContent()}
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-[100dvh] z-10 shadow-2xl">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-[#2B2218] text-[#E6C26E]"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-gradient-to-br from-[#F7F1E5] via-[#F2E9D9] to-[#EAE0CC]">
        {/* Top Header */}
        <header className="px-4 sm:px-6 py-3.5 bg-[#FAF5EB]/90 border-b border-[#E2D2B4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#EFE4CE] text-[#3B2B14] hover:bg-[#E5D3B0]"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E4C27A] to-[#B58328] flex items-center justify-center shadow-sm shrink-0">
              <Users className="w-5 h-5 text-[#1F170A]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-[21px] font-bold text-[#221A10] leading-tight truncate">
                Espace Administration
              </h1>
              <p className="text-[11px] sm:text-xs text-[#6B5A42] truncate">
                Pilotage et gestion de la tontine LES AMIS DU NDJOCKA
              </p>
            </div>
          </div>

          {/* Right Profile & Notifications */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-full hover:bg-[#EDE1C9] transition-colors text-[#2E2315]"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {isLocalRecette && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#DC2626] ring-2 ring-[#FAF5EB]" />}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[#FFFDF8] border border-[#DFC99D] rounded-xl shadow-xl p-3 z-30">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EFE3CB]">
                    <span className="text-xs font-bold text-[#241B10]">{isLocalRecette ? 'Notifications (2) - fictives' : 'Notifications'}</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-[#8C7756] hover:text-[#241B10]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {!isLocalRecette ? <p className="p-2 text-xs text-[#6F5C41]">Aucune notification métier vérifiée.</p> : <div className="space-y-2 text-xs">
                    <div className="p-2 rounded-lg bg-[#FAF3E3]">
                      <p className="font-semibold text-[#2B2012]">Nouveau prêt validé</p>
                      <p className="text-[#6F5C41]">K. Martin - 1 000 € • 26 nov. 2026</p>
                    </div>
                    <div className="p-2 rounded-lg bg-[#FEF2F2]">
                      <p className="font-semibold text-[#991B1B]">Retard à régulariser</p>
                      <p className="text-[#7F1D1D]">C. Mvogo - Sanction 10 €</p>
                    </div>
                  </div>}
                </div>
              )}
            </div>

            <div className="hidden sm:block h-8 w-px bg-[#DFCFAF]" />

            <div className="relative">
              <button type="button" aria-label="Menu du profil" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2.5 group rounded-lg px-1 py-1 hover:bg-[#F0E3CA] focus:outline-none focus:ring-2 focus:ring-[#A5741C]">
                <span className="w-9 h-9 rounded-full bg-[#76521A] text-[#FCE7A2] flex items-center justify-center font-serif font-bold text-xs">AD</span>
                <span className="hidden sm:block leading-tight text-left">
                  <span className="block text-[13px] font-bold text-[#231B11]">Administrateur</span>
                  <span className="block text-[11px] text-[#78654A] max-w-[190px] truncate" title={authenticatedEmail || ""}>{authenticatedEmail || (isLocalRecette ? "Compte de démonstration" : "Compte authentifié")}</span>
                </span>
                <ChevronDown className="w-4 h-4 text-[#6B5A42]" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 z-40 bg-[#FFFDF8] border border-[#DFC99D] rounded-xl shadow-2xl p-2 text-sm text-[#241B10]">
                  {[
                    ['Profil', 'profil'],
                    ['Règlement intérieur', 'reglement'],
                    ['Messagerie', 'messagerie']
                  ].map(([label, key]) => (
                    <button key={key} type="button" onClick={() => { setProfilePanel(key); setProfileOpen(false); }} className="block text-left w-full rounded-lg px-3 py-2 hover:bg-[#F3E7CE]">{label}</button>
                  ))}
                  {isLocalRecette && <a href="?espace=membre" className="block rounded-lg px-3 py-2 hover:bg-[#F3E7CE] border-t border-[#E8D8B8]">Aperçu de l'espace membre</a>}
                  {onSignOut && (
                    <button type="button" onClick={() => { setProfileOpen(false); void onSignOut(); }}
                      className="block text-left w-full rounded-lg px-3 py-2 hover:bg-[#FDEBDD] text-[#8F3F25] border-t border-[#E8D8B8]">
                      Se déconnecter
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Contenu Principal */}
        <main className="p-4 sm:p-5 space-y-4 flex-1">
          {isLocalRecette && activeTab !== 'prets' && activeTab !== 'membres' && activeTab !== 'parametres' && (
            <div role="note" className="rounded-xl bg-[#FFF1D8] border border-[#DFC28A] px-4 py-3 text-xs font-semibold text-[#76501F]">
              {isLocalRecette ? 'RECETTE LOCALE - ' : ''}MODE MAQUETTE - Les KPI et opérations de cette vue sont simulés, pas calculés depuis Supabase.
            </div>
          )}
          {activeTab === 'dashboard' ? (
            isLocalRecette ? <DashboardOverview
              operations={operations}
              onOpenModal={onOpenModal}
              onCreateLoan={openLoanCreator}
            /> : <HistoricalExcelDashboard
              onOpenLoans={() => setActiveTab('prets')}
              onOpenMembers={() => setActiveTab('membres')}
            />
          ) : activeTab === 'membres' ? (
            <section className="space-y-3">
              <div role="group" aria-label="Source des fiches de membres"
                className="flex flex-wrap gap-2 bg-[#FDFBF6] border border-[#E4D3B2] rounded-xl p-2">
                <button type="button" aria-pressed={memberMode === 'source'}
                  onClick={() => setMemberMode('source')}
                  className={memberMode === 'source'
                    ? 'rounded-lg bg-[#C8973A] text-[#281908] text-xs font-bold px-4 py-2'
                    : 'rounded-lg bg-[#F4E9D1] text-[#594323] text-xs px-4 py-2 hover:bg-[#ECD9B2]'}>
                  Annuaire Supabase (lecture seule)
                </button>
                {isLocalRecette && (
                  <button type="button" aria-pressed={memberMode === 'demo'}
                    onClick={() => setMemberMode('demo')}
                    className={memberMode === 'demo'
                      ? 'rounded-lg bg-[#C8973A] text-[#281908] text-xs font-bold px-4 py-2'
                      : 'rounded-lg bg-[#F4E9D1] text-[#594323] text-xs px-4 py-2 hover:bg-[#ECD9B2]'}>
                    Maquette fictive
                  </button>
                )}
              </div>
              {memberMode === 'source' || !isLocalRecette ? (
                <MembersImportedDirectory />
              ) : (
                <MembersModule
                  members={members}
                  onAddMember={onAddMember}
                  onUpdateMember={onUpdateMember}
                />
              )}
            </section>
          ) : activeTab === 'prets' ? (
            <LoansWorkspace
              startCreateKey={createLoanKey}
              members={members}
              onCreateLoan={onCreateLoan}
              onGoToDashboard={() => setActiveTab('dashboard')}
            />
          ) : activeTab === 'parametres' && isLocalRecette ? (
            <SettingsModule />
          ) : !isLocalRecette ? (
            <section role="status" className="rounded-2xl border border-[#E4D3B2] bg-[#FDFBF6] p-6 text-sm text-[#765D39]">
              Ce module n'est pas encore connecté aux données réelles de l'association.
              Les maquettes fictives sont uniquement disponibles en développement local.
              Les parcours Membres et Prêts utilisent les données sources Supabase en lecture seule.
            </section>
          ) : (
            /* Vue secondaire interactive pour les autres onglets du menu */
            <div className="bg-[#FDFBF6] border border-[#E4D3B2] rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3CB] pb-3">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#21180E] capitalize">
                    {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
                  </h2>
                  <p className="text-xs text-[#6B5A42]">
                    Gestion détaillée - LES AMIS DU NDJOCKA
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8C7756] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un membre..."
                      className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#F7F1E5] border border-[#DFC99D] text-[#241B10] focus:outline-none focus:border-[#B68122]"
                    />
                  </div>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className="px-3 py-1.5 rounded-lg gold-pill-active text-[#1B1408] text-xs font-bold"
                  >
                    Retour Tableau de bord
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {members.filter((m) =>
                  m.name.toLowerCase().includes(searchQuery.toLowerCase())
                ).map((m) => (
                  <div
                    key={m.name}
                    className="p-3.5 rounded-xl bg-[#FAF4E8] border border-[#E5D4B2] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#C9962B] to-[#6E4D16] flex items-center justify-center text-[#FFF6DC] font-serif font-bold text-xs">
                        {m.name
                          .split(' ')
                          .map((p) => p[0])
                          .join('')}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[#22190E]">{m.name}</div>
                        <div className="text-xs text-[#736045]">{m.role}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-[#1D7A3C]">{m.cotisations}</div>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold ${
                          m.statut === 'Actif'
                            ? 'bg-[#DCF5E3] text-[#1D7A3C]'
                            : 'bg-[#FDE2E1] text-[#B92B27]'
                        }`}
                      >
                        {m.statut}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {profilePanel && (
            <div role="dialog" aria-modal="true" aria-label="Information du profil" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
              <div className="bg-[#FFFDF8] text-[#2A1E10] border border-[#D4A441] rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-3">
                <div className="flex justify-between gap-3 items-center"><h2 className="font-serif font-bold text-lg">{profilePanel === 'profil' ? (isLocalRecette ? 'Profil de démonstration' : 'Profil administrateur') : profilePanel === 'reglement' ? 'Règlement intérieur' : 'Messagerie'}</h2><button type="button" onClick={() => setProfilePanel(null)} aria-label="Fermer" className="p-2 rounded-lg hover:bg-[#F3E7CE]"><X className="w-4 h-4"/></button></div>
                <p className="text-sm text-[#615037]">{profilePanel === 'profil' ? (isLocalRecette ? 'Aucun utilisateur réel n’est connecté. Photo et informations personnelles à activer après définition des rôles et authentification.' : 'Session NDJOCKA authentifiée. Identifiant : ' + (authenticatedEmail || 'non renseigné') + '. Les informations complémentaires du profil restent à confirmer.') : profilePanel === 'reglement' ? 'Document officiel à fournir et à versionner par le commanditaire. Aucun règlement n’a été inventé.' : 'La diffusion générale ou ciblée nécessite une authentification, des permissions et un backend. Aucun message ne peut être envoyé depuis ce prototype.'}</p>
                <p className="text-xs text-[#8A6C3D]">{isLocalRecette ? 'Prototype uniquement - décisions DEC-014 à DEC-016 en attente.' : 'Données Excel 2026 en consultation, fonctionnalités d’écriture non activées.'}</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export { AdminDashboardView };
