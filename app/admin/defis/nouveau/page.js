import Link from 'next/link';
import ChallengeForm from '../../ChallengeForm';
import styles from '../../admin.module.css';

export const metadata = { title: 'Créer un défi – Administration PULSE' };

// Création d'un défi (US-ADM-02, REC-13). L'accès est contrôlé par le layout admin et par l'API.
export default function NewChallengePage() {
  return (
    <section className={styles.card}>
      <p><Link className={styles.link} href="/admin">← Retour aux défis</Link></p>
      <h2>Créer un défi</h2>
      <ChallengeForm />
    </section>
  );
}
