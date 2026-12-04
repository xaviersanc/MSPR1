// Décide de la fin de session après une erreur d'un appel serveur (sans dépendance React).
// - 403 AUTH_ACCOUNT_DISABLED : compte désactivé pendant la session → « Compte désactivé » ;
// - 401 : session refusée → « Session expirée » si une connexion avait eu lieu, sinon rien ;
// - autre erreur : null (ce n'est pas une fin de session, l'écran affiche son message).
export function authFailure(err, wasConnected) {
  if (err?.status === 403 && err.code === 'AUTH_ACCOUNT_DISABLED') return { status: 'signedOut', reason: 'desactive' };
  if (err?.status === 401) return { status: 'signedOut', reason: wasConnected ? 'session' : null };
  return null;
}
