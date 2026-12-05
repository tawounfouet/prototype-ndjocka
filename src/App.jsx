import React from 'react';
import { AdminDashboardView } from './features/dashboard/AdminDashboardView';
import { MemberMobileView } from './features/member-area/MemberMobileView';
import { QuickActionModal } from './features/operations/QuickActionModal';
import { usePrototypeData } from './app/model/usePrototypeData';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { AuthScreen } from './auth/AuthScreen';
import { AccessPending, AuthLoading, MemberLanding } from './auth/AccessStates';
import { isLocalRecette } from './lib/supabase';

function ProtectedPrototype() {
  const {
    configured, loading, user, role, error, signOut, refresh
  } = useAuth();
  const {
    activeAdminTab, setActiveAdminTab, members, operations, mobileOps,
    modalType, setModalType, handleAddMember, handleUpdateMember,
    handleCreateLoan, handleAddOperation
  } = usePrototypeData();

  // Password-reset deep link is separate from application authorization.
  const parameters = new URLSearchParams(window.location.search);
  const isPasswordReset = parameters.has('reset-password');
  const memberPreview = isLocalRecette && parameters.get('espace') === 'membre';

  if (!configured) return <AuthScreen passwordReset={isPasswordReset} />;
  if (loading) return <AuthLoading />;
  if (isPasswordReset) return <AuthScreen passwordReset />;
  if (!user) return <AuthScreen />;
  if (role === 'none') return (
    <AccessPending user={user} error={error} onSignOut={signOut} onRetry={refresh} />
  );

  // A member is NOT automatically mapped to the fictional member K. Martin.
  if (role === 'member') return <MemberLanding user={user} onSignOut={signOut} />;

  return (
    <div className="min-h-screen w-full bg-[#120F0B] font-sans">
      {memberPreview ? (
        <main className="min-h-screen flex flex-col items-center justify-start p-3 sm:p-8">
          <div className="w-full max-w-md flex items-center justify-between gap-2 text-[#F5E3B3] text-xs mb-3">
            <span>Aperçu membre fictif - réservé à l'administrateur</span>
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
          onSignOut={signOut}
          authenticatedEmail={user.email}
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

export default function App() {
  return (
    <AuthProvider>
      <ProtectedPrototype />
    </AuthProvider>
  );
}
