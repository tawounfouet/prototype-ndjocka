import React from 'react';
import { AlertCircle, ArrowRight, LoaderCircle, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

function AccessCard({ icon: Icon, title, description, children }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F4EBDD] px-4 py-10">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-3">
          <div className="h-12 w-12 grid place-items-center rounded-xl bg-[#F5E7C7] text-[#906819]">
            <Icon className="h-6 w-6" />
          </div>
          <CardTitle className="font-serif text-xl text-[#312210]">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-[#716047]">{description}</p>
          {children}
        </CardContent>
      </Card>
    </main>
  );
}

export function AuthLoading() {
  return <AccessCard icon={LoaderCircle} title="Vérification de la session" description="Vérification de votre identité et de vos habilitations auprès de Supabase.">
    <div role="status" className="text-xs text-[#8F703B]">Connexion en cours...</div>
  </AccessCard>;
}

export function AccessPending({ user, error, onSignOut, onRetry }) {
  return <AccessCard icon={AlertCircle} title="Accès non attribué" description="Votre compte peut être authentifié, mais il n'a pas encore reçu d'autorisation active pour l'application NDJOCKA. Aucun accès administratif n'est accordé automatiquement.">
    <p className="rounded-lg bg-[#F8EEDD] px-3 py-2 text-xs text-[#6D5430] break-all">{user?.email || 'Compte authentifié'}</p>
    {error && <p role="alert" className="rounded-lg bg-[#FFF1E5] px-3 py-2 text-xs text-[#9F4D1B]">{error}</p>}
    <div className="flex flex-col sm:flex-row gap-2">
      <Button variant="gold" type="button" className="flex-1" onClick={onRetry}>Vérifier mon accès <ArrowRight size={15}/></Button>
      <Button variant="outline" type="button" className="flex-1" onClick={onSignOut}>Se déconnecter</Button>
    </div>
    <p className="text-[11px] text-[#8E7857]">Contactez un administrateur pour obtenir une habilitation. Les rôles sont gérés séparément de la connexion.</p>
  </AccessCard>;
}

export function MemberLanding({ user, onSignOut }) {
  return <AccessCard icon={UserRound} title="Bienvenue dans votre espace membre" description="Votre compte dispose du rôle Membre. Le tableau de bord personnel connecté aux données réelles sera intégré après validation des règles métier et des permissions.">
    <div className="flex items-start gap-2 rounded-lg bg-[#F6ECD4] p-3 text-xs text-[#684E23]">
      <ShieldCheck className="w-4 h-4 shrink-0" />
      <span>Aucune fiche de membre fictif ne vous est attribuée automatiquement.</span>
    </div>
    <p className="text-xs text-[#73614A]">{user?.email}</p>
    <Button type="button" variant="outline" className="w-full" onClick={onSignOut}>Se déconnecter <LockKeyhole size={15}/></Button>
  </AccessCard>;
}
