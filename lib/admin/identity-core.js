// Résolution de l'identité pour les PAGES admin (rendues côté serveur), sans dépendance à
// Next.js : testable avec `node --test`. L'identité vient TOUJOURS du jeton validé par le
// service d'auth (authClient.me), jamais d'une valeur fournie par le client.
//
// Fermé par défaut : jeton absent, expiré, falsifié, compte désactivé, service d'auth
// indisponible ou réponse inattendue → null (la page affiche alors le refus). Le contrôle de
// rôle reste fait par checkAdmin (lib/domain/admin-challenges.mjs), pas ici.
export async function resolveIdentity(token, authClient, onError = () => {}) {
  if (typeof token !== 'string' || token === '') return null;
  try {
    return (await authClient.me(token)) ?? null;
  } catch (err) {
    // Le détail va au journal serveur : jamais le jeton, jamais de donnée personnelle.
    onError(err);
    return null;
  }
}
