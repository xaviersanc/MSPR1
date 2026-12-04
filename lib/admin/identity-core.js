// Résolution de l'identité des pages admin à partir du jeton de session (cookie).
// Séparée de identity.js (qui lit le cookie via Next.js) pour être testable sans Next.
//
// FERMÉ PAR DÉFAUT : sans jeton, avec un jeton invalide ou expiré, compte désactivé, service
// d'auth indisponible ou réponse inattendue, la fonction renvoie null (l'espace admin refuse).
// L'identité vient uniquement de authClient.me ; rien n'est lu dans l'URL ni dans un champ
// fourni par le client. Le contrôle de rôle reste fait par le service admin (ACC-SEC-04).
export async function resolveIdentity(token, authClient) {
  if (typeof token !== 'string' || token.length === 0) return null;
  try {
    return await authClient.me(token);
  } catch {
    return null;
  }
}
