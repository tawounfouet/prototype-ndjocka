import React, { useState } from 'react';
import { ArrowRight, BarChart3, Check, ChevronRight, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck, Sparkles, Users, Wallet } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import { NdjockaLogo } from '../shared/ui/NdjockaLogo';
import { useAuth } from './AuthProvider';
import { isLocalRecette } from '../lib/supabase';
import '../styles/auth.css';

const googleEnabled = import.meta.env.VITE_SUPABASE_GOOGLE_ENABLED === 'true';

export function AuthScreen({ passwordReset = false }) {
  const { configured, signIn, signInWithGoogle, sendPasswordReset, updatePassword, user } = useAuth();
  const [mode, setMode] = useState(passwordReset ? 'change' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy || !configured) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'forgot') {
        // Keep the same generic message even if the account does not exist.
        await sendPasswordReset(email);
        setNotice("Si cette adresse possède un compte, un lien de réinitialisation lui sera envoyé.");
      } else if (mode === 'change') {
        if (!user) {
          setError("Ouvrez d'abord le lien de réinitialisation reçu par courriel.");
          return;
        }
        const { error: updateError } = await updatePassword(password);
        if (updateError) setError('Impossible de modifier le mot de passe. Réessayez avec un lien valide.');
        else {
          setNotice('Mot de passe modifié. Vous pouvez accéder à votre espace autorisé.');
          window.history.replaceState({}, '', '/');
          setMode('login');
          setPassword('');
        }
      } else {
        const { error: loginError } = await signIn(email, password);
        if (loginError) setError('Identifiants incorrects ou connexion indisponible.');
      }
    } catch {
      setError("Le service d'authentification est temporairement indisponible.");
    } finally {
      setBusy(false);
    }
  }

  async function googleLogin() {
    if (!googleEnabled || !configured || busy) return;
    setBusy(true);
    setError('');
    try {
      const { error: oauthError } = await signInWithGoogle();
      if (oauthError) setError('La connexion Google est indisponible. Réessayez plus tard.');
    } catch {
      setError('La connexion Google est indisponible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="nd-auth-root">
      <section className="nd-auth-left" aria-label="Connexion Les Amis du NDJOCKA">
        <header className="nd-auth-topbar">
          <div className="flex items-center gap-2.5">
            <span className="nd-auth-brand-icon"><NdjockaLogo size="sm" /></span>
            <div className="leading-tight">
              <strong className="block font-serif text-[15px] sm:text-[17px] tracking-wide text-[#261B0F]">Les Amis du NDJOCKA</strong>
              <span className="block text-[10px] text-[#816A4B]">Gestion de tontine</span>
            </div>
          </div>
          <div className="nd-auth-chip"><span className="nd-auth-dot" /> {isLocalRecette ? 'RECETTE LOCALE - COMPTES FICTIFS' : 'ACCÈS CONTRÔLÉ'}</div>
        </header>

        <div className="nd-auth-left-center">
          <div className="nd-auth-form-wrap">
            <p className="nd-auth-eyebrow"><ShieldCheck size={15} aria-hidden="true" /> Un espace personnel, un accès maîtrisé</p>
            <h1 className="nd-auth-heading">
              {mode === 'forgot' ? 'Récupérer votre accès' : mode === 'change' ? 'Nouveau mot de passe' : <>Bienvenue chez<br /><span>Les Amis du NDJOCKA</span></>}
            </h1>
            <p className="nd-auth-intro">
              {mode === 'forgot'
                ? "Indiquez votre adresse e-mail. Si un compte existe, vous recevrez un lien de réinitialisation."
                : mode === 'change'
                  ? "Choisissez un nouveau mot de passe personnel pour votre compte."
                  : "Connectez-vous pour retrouver votre espace de gestion de la tontine. Chaque accès est soumis aux habilitations accordées par l'association."}
            </p>

            {!configured && (
              <div role="status" className="nd-auth-configuration">
                <LockKeyhole className="w-4 h-4 shrink-0" />
                <div><strong>Connexion en cours de configuration</strong>
                  <span>Le projet Supabase doit encore être associé à Vercel. Aucun compte de démonstration ni contournement n'est activé.</span>
                </div>
              </div>
            )}

            <form onSubmit={submit} className="space-y-4" aria-label="Formulaire de connexion">
              {mode !== 'change' && (
                <div className="space-y-2">
                  <Label htmlFor="nd-auth-email">Adresse e-mail</Label>
                  <div className="relative">
                    <Mail className="nd-auth-field-icon" size={17} aria-hidden="true"/>
                    <Input id="nd-auth-email" type="email" name="email" autoComplete="email" placeholder="vous@association.fr"
                      value={email} onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 nd-auth-input" required disabled={!configured || busy}/>
                  </div>
                </div>
              )}
              {mode !== 'forgot' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="nd-auth-password">{mode === 'change' ? 'Nouveau mot de passe' : 'Mot de passe'}</Label>
                    {mode === 'login' && (
                      <button type="button" className="text-[11px] font-semibold text-[#946619] hover:underline"
                        onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}>Mot de passe oublié ?</button>
                    )}
                  </div>
                  <div className="relative">
                    <KeyRound className="nd-auth-field-icon" size={17} aria-hidden="true" />
                    <Input id="nd-auth-password" type={visible ? 'text' : 'password'}
                      autoComplete={mode === 'change' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'change' ? 'Au moins 12 caractères' : 'Votre mot de passe'}
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      minLength={mode === 'change' ? 12 : undefined}
                      className="pl-10 pr-12 nd-auth-input" required disabled={!configured || busy}/>
                    <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#8D7856] hover:bg-[#F4EBD8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BF8F31]">
                      {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              )}

              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
              {notice && <p role="status" className="rounded-lg border border-[#D5E4D0] bg-[#F0F7EC] px-3 py-2 text-xs text-[#315D2C]">{notice}</p>}
              <Button type="submit" variant="gold" size="lg" className="w-full nd-auth-submit" disabled={!configured || busy}>
                {busy ? 'Veuillez patienter...' : mode === 'forgot' ? 'Envoyer le lien' : mode === 'change' ? 'Modifier le mot de passe' : 'Se connecter'}
                {!busy && <ArrowRight size={17}/>}
              </Button>
              {mode !== 'login' && (
                <button type="button" onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                  className="mx-auto block text-[12px] font-semibold text-[#765625] hover:underline">Retour à la connexion</button>
              )}
            </form>

            {mode === 'login' && (
              <div className="mt-6">
                <div className="flex items-center gap-3 text-[#9F8E74] text-[11px]">
                  <span className="h-px flex-1 bg-[#DDD2BE]"/><span>ou continuer avec</span><span className="h-px flex-1 bg-[#DDD2BE]"/>
                </div>
                <Button type="button" variant="outline" className="mt-4 w-full h-11 gap-2"
                  disabled={!configured || !googleEnabled || busy} onClick={googleLogin}>
                  <span className="font-bold text-[18px] text-[#4285F4]">G</span>
                  Google {googleEnabled ? '' : '(non configuré)'}
                </Button>
                <p className="text-center text-[11px] mt-3 leading-relaxed text-[#8B785A]">
                  Une identité Google ne donne aucun droit financier ni accès administrateur.
                </p>
              </div>
            )}

            <div className="nd-auth-safety">
              <ShieldCheck className="w-5 h-5 shrink-0 text-[#9A6E22]" aria-hidden="true"/>
              <div><strong>Accès réservés aux membres autorisés</strong>
                <p>Les rôles sont attribués par l'association. Une simple inscription ne permet pas de consulter les données de la tontine.</p>
              </div>
            </div>
            <p className="mt-5 text-center text-xs text-[#7F6B4E]">Vous n'avez pas encore de compte ? Contactez un administrateur pour obtenir une invitation.</p>
          </div>
        </div>

        <footer className="nd-auth-left-footer">
          <span>© 2026 Les Amis du NDJOCKA</span>
          <span className="inline-flex items-center gap-1"><LockKeyhole size={12}/> Accès contrôlé</span>
        </footer>
      </section>

      <aside className="nd-auth-right" aria-label="Présentation de NDJOCKA, chiffres fictifs">
        <div className="nd-auth-orbit nd-auth-orbit-one" aria-hidden="true"/>
        <div className="nd-auth-orbit nd-auth-orbit-two" aria-hidden="true"/>
        <header className="nd-auth-showcase-header">
          <div className="inline-flex items-center gap-2 text-[#F8D984] text-[11px] font-bold tracking-[0.16em]">
            <span className="h-2 w-2 rounded-full bg-[#E3BC60] shadow-[0_0_12px_#D4A441]"/> NDJOCKA
          </div>
          <span className="nd-auth-showcase-badge">Démonstrateur</span>
        </header>

        <div className="nd-auth-showcase-body">
          <div className="nd-auth-showcase-icon"><BarChart3 size={27}/></div>
          <h2 className="nd-auth-showcase-heading">Ensemble, plus forts.<br/><em>Une tontine bien pilotée.</em></h2>
          <p className="nd-auth-showcase-copy">Cotisations, épargne, prêts et réunions. Un espace partagé pour mieux organiser la vie de notre association.</p>

          <Card className="nd-auth-mock-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="uppercase tracking-wider text-[10px] text-[#E6D8B9] font-bold">Aperçu du tableau de bord</span>
                <span className="rounded-full bg-white/10 border border-white/10 px-2 py-1 text-[9px] text-[#FFE0A6]">Exemple fictif</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="nd-auth-mock-stat"><Users size={16}/><small>Membres</small><strong>Suivi centralisé</strong></div>
                <div className="nd-auth-mock-stat"><Wallet size={16}/><small>Opérations</small><strong>Historique dédié</strong></div>
              </div>
              <div className="flex items-center justify-between gap-2 my-4 text-[11px] text-[#E7D7B3]">
                <span>Évolution illustrative</span><Sparkles size={16} aria-hidden="true"/>
              </div>
              <svg role="img" aria-label="Courbe décorative de démonstration" viewBox="0 0 430 130" className="w-full h-auto">
                <defs><linearGradient id="nd-auth-chart-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#DFB85E" stopOpacity=".3"/><stop offset="100%" stopColor="#DFB85E" stopOpacity="0"/></linearGradient></defs>
                <path d="M0 22H430M0 62H430M0 102H430" stroke="rgba(255,255,255,.1)" strokeWidth="1"/>
                <path d="M0 94C31 90 40 56 70 70S120 108 150 76S188 29 228 54S264 85 298 48S346 68 380 36S413 42 430 23V130H0Z" fill="url(#nd-auth-chart-area)"/>
                <path d="M0 94C31 90 40 56 70 70S120 108 150 76S188 29 228 54S264 85 298 48S346 68 380 36S413 42 430 23" fill="none" stroke="#E4C16C" strokeWidth="3" strokeLinecap="round"/>
              </svg>
              <div className="flex justify-between gap-2 text-[10px] text-[#F4DDA6] border-t border-white/10 pt-3">
                <span className="inline-flex items-center gap-1"><Check size={13}/> Gestion collective</span>
                <span className="inline-flex items-center gap-1">Tableau de bord <ChevronRight size={13}/></span>
              </div>
            </CardContent>
          </Card>

          <div className="nd-auth-right-footnote"><ShieldCheck size={17} /> Identité vérifiée et habilitations métier distinctes.</div>
        </div>
        <footer className="nd-auth-showcase-footer">
          <span>Une association, une vision commune.</span>
          <span>01 / 01</span>
        </footer>
      </aside>
    </main>
  );
}
