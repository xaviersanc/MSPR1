import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAdminChallengeService } from '@/lib/admin/service';
import { getCurrentIdentity } from '@/lib/admin/identity';
import AdminRefusal from '../../AdminRefusal';
import ChallengeForm from '../../ChallengeForm';
import { formatDate } from '../../format';
import styles from '../../admin.module.css';

export const dynamic = 'force-dynamic';

// Modification (OPEN, UPCOMING) ou consultation seule (CLOSED) d'un défi (US-ADM-03, REC-13).
export default async function ChallengePage({ params }) {
  const { id } = await params;
  const result = await getAdminChallengeService().getChallenge(await getCurrentIdentity(), id);
  if (result.status === 401 || result.status === 403) return <AdminRefusal status={result.status} />;
  if (result.status === 404) notFound();
  if (result.status !== 200) return <p className={styles.error} role="alert">{result.body.message}</p>;

  const { editable, ...challenge } = result.body;
  return (
    <section className={styles.card}>
      <p><Link className={styles.link} href="/admin">← Retour aux défis</Link></p>
      {editable ? (
        <>
          <h2>Modifier « {challenge.title} »</h2>
          <ChallengeForm challenge={challenge} />
        </>
      ) : (
        <>
          <h2>{challenge.title}</h2>
          <p className={styles.hint}>Ce défi est clôturé : il peut être consulté mais n’est plus modifiable.</p>
          <dl className={styles.dl}>
            <dt>Catégorie</dt><dd>{challenge.category}</dd>
            <dt>Statut</dt><dd>{challenge.status}</dd>
            <dt>Période</dt><dd>du {formatDate(challenge.startDate)} au {formatDate(challenge.endDate)}</dd>
            <dt>Objectif</dt><dd>{challenge.targetValue} {challenge.unit}</dd>
            <dt>Description</dt><dd>{challenge.description}</dd>
          </dl>
        </>
      )}
    </section>
  );
}
