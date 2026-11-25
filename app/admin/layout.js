import { getCurrentIdentity } from '@/lib/admin/identity';
import { checkAdmin } from '@/lib/domain/admin-challenges.mjs';
import AdminRefusal from './AdminRefusal';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administration PULSE' };

// Espace distinct réservé à FUNCTIONAL_ADMIN (RG-ADM-01). Ce contrôle d'affichage s'ajoute
// à celui du service, refait à chaque page et à chaque appel d'API (ACC-AUTH-15).
export default async function AdminLayout({ children }) {
  const identity = await getCurrentIdentity();
  const denied = checkAdmin(identity);
  if (denied) return <AdminRefusal status={denied.status} />;

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1>Administration PULSE</h1>
        <span className={styles.who}>{identity.displayName} • {identity.role}</span>
      </header>
      <main className={styles.main}>
        {children}
        <p className={styles.notice}>
          L’administration fonctionnelle ne donne aucun accès aux objectifs, préférences ou progressions individuelles.
        </p>
      </main>
    </div>
  );
}
