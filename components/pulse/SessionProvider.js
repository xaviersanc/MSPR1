'use client';
// Contexte utilisateur (KAN-65) et garde des pages de l'espace (KAN-70).
//
// - À l'ouverture d'une page, l'identité est redemandée au SERVEUR (GET /api/session). Le rôle
//   affiché vient donc toujours du service d'authentification, jamais d'une donnée locale.
// - Session absente (401, jamais connecté) → connexion. Session refusée après une connexion
//   → « Session expirée ». Compte désactivé en cours de session (403) → « Compte désactivé ».
// - Service indisponible → message clair et bouton « Réessayer », sans déconnecter.
// - La garde est un CONFORT d'affichage : la vraie protection est faite par le serveur sur
//   chaque appel (ACC-AUTH-15).
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { session } from '@/services/api';
import { Alert } from './ui';
import { LOGIN_MESSAGES } from './labels';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

// Constante de module : un tableau recréé à chaque rendu relancerait la vérification en boucle.
const ALL_ROLES = ['USER', 'FUNCTIONAL_ADMIN'];

export function SessionProvider({ children, roles = ALL_ROLES }) {
  const router = useRouter();
  const [state, setState] = useState({ status: 'loading', identity: null });

  // Fin de session imposée par le serveur. `reason` : 'session' (401) ou 'desactive' (403).
  const endSession = useCallback((reason) => {
    const known = session.wasConnected();
    session.logout();
    router.replace(reason === 'desactive' || known ? `/connexion?raison=${reason}` : '/connexion');
  }, [router]);

  // Une erreur d'authentification sur n'importe quel appel : 401 = session expirée (REC-S10),
  // 403 AUTH_ACCOUNT_DISABLED = compte désactivé pendant la session. Renvoie true si traitée.
  const handleAuthError = useCallback((err) => {
    if (err?.status === 401) {
      endSession('session');
      return true;
    }
    if (err?.status === 403 && err.code === 'AUTH_ACCOUNT_DISABLED') {
      endSession('desactive');
      return true;
    }
    return false;
  }, [endSession]);

  const check = useCallback(async () => {
    setState({ status: 'loading', identity: null });
    try {
      const identity = await session.current();
      if (!roles.includes(identity.role)) {
        setState({ status: 'forbidden', identity });
        return;
      }
      setState({ status: 'ready', identity });
    } catch (err) {
      if (!handleAuthError(err)) setState({ status: 'unavailable', identity: null });
    }
  }, [handleAuthError, roles]);

  useEffect(() => { check(); }, [check]);

  const logout = useCallback(async () => {
    await session.logout();
    router.replace('/connexion');
  }, [router]);

  if (state.status === 'loading') {
    return <div className="loading-page" role="status" aria-live="polite">Chargement de votre espace…</div>;
  }
  if (state.status === 'unavailable') {
    return (
      <main className="main" id="contenu">
        <Alert message={LOGIN_MESSAGES.AUTH_SERVICE_UNAVAILABLE} />
        <div className="form-actions"><button className="btn btn--primary" type="button" onClick={check}>Réessayer</button></div>
      </main>
    );
  }
  if (state.status === 'forbidden') {
    return (
      <main className="main" id="contenu">
        <Alert message={{ tone: 'warning', title: 'Espace réservé', text: 'Cet espace n’est pas accessible avec votre profil.' }} />
      </main>
    );
  }

  return (
    <SessionContext.Provider value={{ identity: state.identity, logout, handleAuthError }}>
      {children}
    </SessionContext.Provider>
  );
}
