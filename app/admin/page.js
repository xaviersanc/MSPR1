import Link from 'next/link';
import { getAdminChallengeService } from '@/lib/admin/service';
import { getCurrentIdentity } from '@/lib/admin/identity';
import { isChallengeEditable } from '@/lib/domain/challenge-rules.mjs';
import AdminRefusal from './AdminRefusal';
import { formatPeriod } from './format';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';

const MESSAGES = { cree: 'Le défi a été créé.', modifie: 'Le défi a été modifié.' };

// Liste des défis administrables (US-ADM-01, REC-11). « Modifier » sur OPEN et UPCOMING, « Consulter » sur CLOSED.
export default async function AdminChallengesPage({ searchParams }) {
  const { message } = await searchParams;
  const result = await getAdminChallengeService().listChallenges(await getCurrentIdentity());
  if (result.status === 401 || result.status === 403) return <AdminRefusal status={result.status} />;

  return (
    <>
      <div className={styles.toolbar}>
        <nav className={styles.tabs} aria-label="Rubriques d’administration">
          <span className={`${styles.tab} ${styles.tabActive}`} aria-current="page">Défis</span>
          <span className={`${styles.tab} ${styles.tabDisabled}`} title="Prévu en itération 3 si la capacité le permet">
            Contenus (secondaire)
          </span>
        </nav>
        <Link className={styles.button} href="/admin/defis/nouveau">+ Créer un défi</Link>
      </div>

      {MESSAGES[message] && <p className={styles.success} role="status">{MESSAGES[message]}</p>}

      {result.status !== 200 ? (
        <p className={styles.error} role="alert">{result.body.message}</p>
      ) : result.body.length === 0 ? (
        <p>Aucun défi pour le moment. <Link className={styles.link} href="/admin/defis/nouveau">Créer le premier défi</Link></p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className={styles.srOnly}>Défis collectifs</caption>
            <thead>
              <tr><th scope="col">Titre</th><th scope="col">Catégorie</th><th scope="col">Statut</th><th scope="col">Période</th><th scope="col">Actions</th></tr>
            </thead>
            <tbody>
              {result.body.map((c) => (
                <tr key={c.challengeId}>
                  <td>{c.title}</td>
                  <td>{c.category}</td>
                  <td><span className={`${styles.status} ${styles[c.status]}`}>{c.status}</span></td>
                  <td>{formatPeriod(c.startDate, c.endDate)}</td>
                  <td>
                    <Link className={styles.link} href={`/admin/defis/${encodeURIComponent(c.challengeId)}`}>
                      {isChallengeEditable(c) ? 'Modifier' : 'Consulter'}
                      <span className={styles.srOnly}> {c.title}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
