'use client';
// P1 – Connexion (KAN-64). Messages distincts pour 401, 403 et 503 (RG-AUTH-06) ; champ vide
// signalé sous le champ (400) ; le message 401 ne révèle jamais si le compte existe.
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { session } from '@/services/api';
import { Alert, Field, PrivacyNote, fieldA11y } from '@/components/pulse/ui';
import { LOGIN_MESSAGES, loginMessage } from '@/components/pulse/labels';

// Raison de retour sur la connexion, posée par la garde de l'espace (SessionProvider).
const REASON_MESSAGES = {
  session: LOGIN_MESSAGES.SESSION_EXPIRED,
  desactive: LOGIN_MESSAGES.AUTH_ACCOUNT_DISABLED,
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(REASON_MESSAGES[params.get('raison')] ?? null);
  const [busy, setBusy] = useState(false);
  const alertRef = useRef(null);

  // Déjà connecté (onglet rouvert) : on redemande l'identité au serveur et on ouvre l'espace
  // du rôle retourné, comme après une connexion. Jeton refusé : on reste sur la connexion.
  useEffect(() => {
    if (!session.wasConnected() || params.get('raison')) return;
    session.current()
      .then((identity) => router.replace(identity.role === 'FUNCTIONAL_ADMIN' ? '/admin' : '/espace'))
      .catch(() => {});
  }, [router, params]);

  // Le message d'erreur reçoit le focus pour être lu immédiatement au clavier / lecteur d'écran.
  useEffect(() => {
    if (message && message !== LOGIN_MESSAGES.SESSION_EXPIRED) alertRef.current?.focus();
  }, [message]);

  async function onSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Saisissez votre adresse e-mail.';
    if (!password) nextErrors.password = 'Saisissez votre mot de passe.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    setMessage(null);
    try {
      const identity = await session.login(email.trim(), password);
      // P1 : on ouvre l'espace correspondant au rôle retourné par le service.
      router.replace(identity.role === 'FUNCTIONAL_ADMIN' ? '/admin' : '/espace');
    } catch (err) {
      setPassword(''); // on ne garde jamais un mot de passe refusé dans le champ
      if (err.code === 'AUTH_BAD_REQUEST') {
        setErrors({ email: 'Vérifiez votre adresse e-mail.', password: 'Vérifiez votre mot de passe.' });
      } else {
        setMessage(loginMessage(err.code));
      }
      setBusy(false);
    }
  }

  return (
    <main className="auth" id="contenu">
      <div className="auth__card">
        <section className="auth__intro" aria-labelledby="t-intro">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-healthai-coach.png" alt="HealthAI Coach" width="132" height="94" />
          <h1 id="t-intro">Bienvenue dans PULSE</h1>
          <p className="muted">Votre espace personnel pour suivre vos objectifs, vos défis et votre progression.</p>
          <PrivacyNote />
        </section>

        <section className="auth__form" aria-labelledby="t-login">
          <h2 id="t-login" style={{ fontSize: '1.5rem' }}>Se connecter</h2>
          <p className="muted small" style={{ margin: '4px 0 24px' }}>
            Les champs marqués <span className="req">*</span> sont obligatoires.
          </p>

          <div ref={alertRef} tabIndex={-1} style={{ outline: 'none', marginBottom: message ? 20 : 0 }}>
            <Alert message={message} />
          </div>

          <form onSubmit={onSubmit} noValidate>
            <Field id="email" label="Adresse e-mail" required error={errors.email}>
              <input className="input" type="email" autoComplete="username" value={email}
                placeholder="prenom.nom@demo.healthaicoach.fr"
                onChange={(e) => setEmail(e.target.value)} {...fieldA11y('email', errors.email, true)} />
            </Field>
            <Field id="password" label="Mot de passe" required error={errors.password}>
              <input className="input" type="password" autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} {...fieldA11y('password', errors.password, true)} />
            </Field>
            <div className="form-actions">
              <button className="btn btn--primary btn--block" type="submit" disabled={busy} aria-busy={busy}
                style={busy ? { background: 'var(--brand-teal-strong)', color: '#fff', opacity: 0.85 } : undefined}>
                {busy ? <><span className="spinner" aria-hidden="true" />Connexion en cours…</> : 'Se connecter'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
