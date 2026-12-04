import AdminRefusal from './admin/AdminRefusal';

// Rendu par forbidden() : réponse HTTP 403 (rôle insuffisant, compte désactivé).
export const metadata = { title: 'Accès réservé' };

export default function Forbidden() {
  return <AdminRefusal status={403} />;
}
