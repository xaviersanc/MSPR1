import 'server-only';

// Identité pour les PAGES admin (app/admin), rendues côté serveur.
//
// Les routes API admin sont branchées sur l'auth de M1 (jeton Bearer, voir lib/admin/routes.js).
// Les pages, elles, ne reçoivent pas d'en-tête Authorization lors d'une navigation : il faut
// un mécanisme de session côté navigateur (cookie httpOnly posé à la connexion, ou pages
// rendues côté client qui appellent /api/admin/* avec le jeton). Choix à faire avec M1 et M3.
//
// En attendant, cette fonction renvoie null : l'espace admin est FERMÉ par défaut (401),
// jamais ouvert par défaut. Elle doit renvoyer l'identité validée par authClient.me :
// { userId, email, displayName, role, accountStatus }, ou null.
export async function getCurrentIdentity() {
  return null;
}
