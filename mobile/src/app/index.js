// Accueil : oriente vers l'espace du rôle si une session existe (vérifiée par le serveur),
// sinon vers la connexion.
import { Redirect } from 'expo-router';
import { homeFor } from '../session/routing';
import { useSession } from '../session/SessionProvider';
import { SessionGate } from '../session/SessionGate';

export default function Index() {
  const { status, identity } = useSession();
  if (status === 'signedIn') return <Redirect href={homeFor(identity)} />;
  if (status === 'signedOut') return <Redirect href="/connexion" />;
  return <SessionGate />;
}
