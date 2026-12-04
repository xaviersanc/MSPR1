// Contexte de session de l'application (KAN-65) et règles de fin de session (KAN-70).
//
// - Au démarrage, l'identité est demandée au SERVEUR (GET /api/session, cookie httpOnly).
//   Le rôle affiché vient donc toujours du service d'authentification.
// - 401 après une connexion → « Session expirée » ; 403 AUTH_ACCOUNT_DISABLED (compte désactivé
//   pendant la session) → « Compte désactivé » ; service indisponible → message + « Réessayer ».
// - La garde de l'espace est un CONFORT d'affichage : la vraie protection est faite par le
//   serveur sur chaque appel (ACC-AUTH-15).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { session } from '../api';
import { authFailure } from './authFailure.js';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  // status : checking | signedIn | signedOut | unavailable
  const [state, setState] = useState({ status: 'checking', identity: null, reason: null });
  const connected = useRef(false); // une connexion a eu lieu pendant cette exécution de l'app

  const end = useCallback((failure) => {
    connected.current = false;
    session.logout(); // efface le cookie côté serveur (sans attendre)
    setState({ status: 'signedOut', identity: null, reason: failure.reason });
  }, []);

  const check = useCallback(async () => {
    setState((s) => ({ ...s, status: 'checking' }));
    try {
      const identity = await session.current();
      connected.current = true;
      setState({ status: 'signedIn', identity, reason: null });
    } catch (err) {
      const failure = authFailure(err, connected.current);
      if (failure) end(failure);
      else setState({ status: 'unavailable', identity: null, reason: null });
    }
  }, [end]);

  useEffect(() => { check(); }, [check]);

  const login = useCallback(async (email, password) => {
    const identity = await session.login(email, password);
    connected.current = true;
    setState({ status: 'signedIn', identity, reason: null });
    return identity;
  }, []);

  const logout = useCallback(async () => {
    connected.current = false;
    await session.logout();
    setState({ status: 'signedOut', identity: null, reason: null });
  }, []);

  // Pour les écrans : une erreur d'authentification sur n'importe quel appel met fin à la
  // session (REC-S10). Renvoie true si l'erreur a été traitée ici.
  const handleAuthError = useCallback((err) => {
    const failure = authFailure(err, true);
    if (!failure) return false;
    end(failure);
    return true;
  }, [end]);

  const clearReason = useCallback(() => setState((s) => ({ ...s, reason: null })), []);

  const value = useMemo(
    () => ({ ...state, login, logout, retry: check, handleAuthError, clearReason }),
    [state, login, logout, check, handleAuthError, clearReason],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
