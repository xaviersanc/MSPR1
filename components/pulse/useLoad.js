'use client';
// Chargement d'une donnée via services/api, avec les trois états qu'une page doit savoir
// afficher : chargement, erreur (sans détail technique), données.
import { useCallback, useEffect, useState } from 'react';
import { useSession } from './SessionProvider';

export function useLoad(loader) {
  const { handleAuthError } = useSession();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const reload = useCallback(async () => {
    try {
      const data = await loader();
      setState({ status: 'ready', data, error: null });
    } catch (err) {
      if (!handleAuthError(err)) setState({ status: 'error', data: null, error: err });
    }
  }, [loader, handleAuthError]);

  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload, setData: (data) => setState({ status: 'ready', data, error: null }) };
}
