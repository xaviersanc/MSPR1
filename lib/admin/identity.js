import 'server-only';

// Point d'attache entre l'administration (M4) et l'authentification (M1).
//
// Doit renvoyer l'identité de l'utilisateur connecté, validée par le service d'authentification
// (réponse de GET /api/v1/auth/me via le client auth de M1) : { userId, email, displayName, role, accountStatus },
// ou null si personne n'est connecté ou si le jeton est invalide.
//
// Tant que M1 n'a pas livré la session et le client auth, cette fonction renvoie null :
// l'espace admin est FERMÉ par défaut (401), jamais ouvert par défaut.
// À remplacer par l'appel à la fonction de M1, sans rien changer d'autre côté admin.
export async function getCurrentIdentity() {
  return null;
}
