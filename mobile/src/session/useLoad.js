// Chargement d'une donnée via l'API, avec les trois états qu'un écran doit savoir afficher :
// chargement, erreur (sans détail technique), données. Une erreur d'authentification est
// confiée à la session (retour à la connexion avec le bon message).
// La donnée est rechargée à chaque retour sur l'écran (onglets).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSession } from './SessionProvider';

export function useLoad(loader) {
  const { handleAuthError } = useSession();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const mounted = useRef(true);

  useEffect(() => () => { mounted.current = false; }, []);

  const reload = useCallback(async () => {
    try {
      const data = await loader();
      if (mounted.current) setState({ status: 'ready', data, error: null });
    } catch (err) {
      if (!handleAuthError(err) && mounted.current) setState({ status: 'error', data: null, error: err });
    }
  }, [loader, handleAuthError]);

  // Rechargé à chaque affichage de l'écran (retour sur un onglet) : l'écran reflète toujours
  // l'état réel après une action faite ailleurs.
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  const setData = useCallback((data) => setState({ status: 'ready', data, error: null }), []);
  return { ...state, reload, setData };
}
