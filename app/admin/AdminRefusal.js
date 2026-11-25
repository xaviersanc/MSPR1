import styles from './admin.module.css';

// Refus d'accès propre (REC-12, HAC-UX-001 p. 11 « Droits insuffisants ») : aucun contenu admin,
// aucun détail technique. Le refus réel est fait côté serveur par le service.
export default function AdminRefusal({ status }) {
  const notLoggedIn = status === 401;
  return (
    <main className={styles.refusal} role="alert">
      <h1>{notLoggedIn ? 'Connexion nécessaire' : 'Accès réservé'}</h1>
      <p>
        {notLoggedIn
          ? 'Votre session a expiré ou vous n’êtes pas connecté. Merci de vous reconnecter.'
          : 'Cet espace est réservé à l’administration fonctionnelle de PULSE.'}
      </p>
      <p><a className={styles.link} href="/">Revenir à l’accueil</a></p>
    </main>
  );
}
