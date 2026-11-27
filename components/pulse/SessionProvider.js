'use client';
// Contexte utilisateur (KAN-65) et garde des pages de l'espace (KAN-70).
//
// - À l'ouverture d'une page, l'identité est redemandée au SERVEUR (GET /api/session). Le rôle
//   affiché vient donc toujours du service d'authentification, jamais d'une donnée locale.
// - Sans jeton → page de connexion. Jeton refusé (401) → connexion avec « Session expirée ».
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

  const expire = useCallback(() => {
    session.logout();
    router.replace('/connexion?raison=session');
  }, [router]);

  const check = useCallback(async () => {
    if (!session.hasToken()) {
      router.replace('/connexion');
      return;
    }
    setState({ status: 'loading', identity: null });
    try {
      const identity = await session.current();
      if (!roles.includes(identity.role)) {
        setState({ status: 'forbidden', identity });
        return;
      }
      setState({ status: 'ready', identity });
    } catch (err) {
      if (err.status === 401 || err.status === 403) expire();
      else setState({ status: 'unavailable', identity: null });
    }
  }, [router, expire, roles]);

  useEffect(() => { check(); }, [check]);

  // Pour les pages : une erreur 401 sur n'importe quel appel = session expirée (REC-S10).
  const handleAuthError = useCallback((err) => {
    if (err?.status === 401) {
      expire();
      return true;
    }
    return false;
  }, [expire]);

  const logout = useCallback(() => {
    session.logout();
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
