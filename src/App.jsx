import React from 'react';
import { AdminDashboardView } from './features/dashboard/AdminDashboardView';
import { MemberMobileView } from './features/member-area/MemberMobileView';
import { QuickActionModal } from './features/operations/QuickActionModal';
import { usePrototypeData } from './app/model/usePrototypeData';

export default function App() {
  const {
    activeAdminTab, setActiveAdminTab, members, operations, mobileOps,
    modalType, setModalType, handleAddMember, handleUpdateMember,
    handleCreateLoan, handleAddOperation
  } = usePrototypeData();

  // Accès provisoire : ?espace=membre est un aperçu, jamais une authentification.
  const memberPreview = new URLSearchParams(window.location.search).get('espace') === 'membre';

  return (
    <div className="min-h-screen w-full bg-[#120F0B] font-sans">
      {memberPreview ? (
        <main className="min-h-screen flex flex-col items-center justify-start p-3 sm:p-8">
          <div className="w-full max-w-md flex items-center justify-between gap-2 text-[#F5E3B3] text-xs mb-3">
            <span>Aperçu membre - données fictives</span>
            <a href="/" className="underline underline-offset-2 hover:text-white">Retour à l'administration</a>
          </div>
          <MemberMobileView mobileOps={mobileOps} />
        </main>
      ) : (
        <AdminDashboardView
          operations={operations}
          members={members}
          onAddMember={handleAddMember}
          onUpdateMember={handleUpdateMember}
          onCreateLoan={handleCreateLoan}
          onOpenModal={setModalType}
          activeTab={activeAdminTab}
          setActiveTab={setActiveAdminTab}
        />
      )}
      <QuickActionModal
        members={members}
        modalType={modalType}
        onClose={() => setModalType(null)}
        onSubmit={handleAddOperation}
      />
    </div>
  );
}
