'use client';
// Page d'accueil : oriente vers l'espace si une session existe, sinon vers la connexion.
// L'espace revérifie toujours la session auprès du serveur (cookie httpOnly) : l'indice local ne suffit pas.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { session } from '@/services/api';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(session.wasConnected() ? '/espace' : '/connexion');
  }, [router]);
  return <p style={{ textAlign: 'center', marginTop: '4rem', fontFamily: 'system-ui, sans-serif' }}>Chargement…</p>;
}
