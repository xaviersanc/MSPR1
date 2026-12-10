import { forbidden, unauthorized } from 'next/navigation';
import { getCurrentIdentity } from '@/lib/admin/identity';
import { checkAdmin } from '@/lib/domain/admin-challenges.mjs';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administration PULSE' };

// Espace distinct réservé à FUNCTIONAL_ADMIN (RG-ADM-01). Ce contrôle d'affichage s'ajoute
// à celui du service, refait à chaque page et à chaque appel d'API (ACC-AUTH-15).
export default async function AdminLayout({ children }) {
  const identity = await getCurrentIdentity();
  const denied = checkAdmin(identity);
  // Refus avec le vrai statut HTTP : 401 (pas de session valide) ou 403 (rôle insuffisant,
  // compte désactivé). Les pages app/unauthorized.js et app/forbidden.js affichent le texte ;
  // aucun contenu admin n'est rendu.
  if (denied) {
    if (denied.status === 401) unauthorized();
    forbidden();
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          {/* emblème du logo, décoratif : le nom de l'espace est dans le titre */}
          <img src="/logo-emblem.png" alt="" width={37} height={36} />
          <div>
            <h1>Administration PULSE</h1>
            <small>HealthAI Coach</small>
          </div>
        </div>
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
