import AdminRefusal from './admin/AdminRefusal';

// Rendu par unauthorized() : réponse HTTP 401 (session absente, expirée ou invalide).
export const metadata = { title: 'Connexion nécessaire' };

export default function Unauthorized() {
  return <AdminRefusal status={401} />;
}
