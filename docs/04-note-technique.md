# L5 – Note technique

> À remplir au fil du développement. Peut être intégrée au README.

## Organisation du code

```
app/api/v1/auth/{login,me}   Service d'authentification HAC-API-001 (routes HTTP minces)
app/api/session              Connexion/identité côté PULSE (passe par le client auth)
app/api/admin/ping           Modèle de route réservée à FUNCTIONAL_ADMIN (REC-12)
auth/service/                Zone ISOLÉE du service : logique (authService), jetons, persistance Supabase
auth/authClient.js           SEUL appelant du service dans PULSE (URL = AUTH_SERVICE_URL)
auth/errors.js               Codes et messages d'erreur HAC-API-001
lib/guards.js                requireAuth, requireRole, withAuth (contrôle d'accès serveur)
lib/http.js, lib/errors.js   Format d'erreur {code, message}, 500 générique sans détail
lib/logger.js                Journal à liste blanche (jamais de mot de passe ni de jeton)
lib/supabase.js              Client Supabase serveur (clé secrète, `server-only`)
db/, scripts/                Schéma SQL, données de démo, seed, interrupteur 503
tests/                       Tests node:test (service, client, gardes)
```

## Composants métier principaux

## Dépendances externes

## Intégration du service d'authentification

- Le service (`auth/service`) implémente `POST /api/v1/auth/login` et `GET /api/v1/auth/me` avec les codes 200/400/401/403/503. Jeton opaque (256 bits aléatoires), seul son hachage SHA-256 est stocké (`sessions`), expiration 3600 s. Mots de passe en bcrypt.
- PULSE n'appelle jamais le service en direct : tout passe par `auth/authClient.js`, qui lit `AUTH_SERVICE_URL`. Remplacer le service par le vrai ne change que cette variable.
- Le client contrôle chaque réponse avant usage (forme, rôle, statut, `tokenType`, code d'erreur attendu pour le statut). Réponse invalide, inattendue, timeout (5 s) ou erreur réseau = **503 `AUTH_SERVICE_UNAVAILABLE`**, jamais un 500 ni un crash (HAC-TECH-001 §4.5). Le texte d'erreur du service n'est pas relayé.
- **503 reproductible (REC-04)** : `npm run auth:503 -- on` (puis `off`) bascule `app_settings.auth_service_unavailable`, sans redéploiement. Équivalent SQL dans `docs/deploiement.md`.
- 401 identique pour « email inconnu » et « mauvais mot de passe » (hachage factice comparé dans les deux cas) ; 403 seulement si email et mot de passe sont corrects.

## Choix de sécurité et contrôles

- Identité issue du jeton validé (`requireAuth`), jamais d'un identifiant fourni par le client ; rôle contrôlé côté serveur (`requireRole`), 403 `FORBIDDEN` pour un USER sur une route admin.
- Clé secrète Supabase serveur uniquement (`server-only`, jamais `NEXT_PUBLIC_*`) ; RLS activé sans policy sur toutes les tables.
- Erreurs `{code, message}`, 500 générique sans stack trace. Journal à liste blanche (`status`, `code`, `route`...) : mot de passe, jeton, email jamais écrits. Réponses `Cache-Control: no-store`.

## Limites connues

- Pas de limitation de débit sur `/login` (force brute) ni de purge des sessions expirées : à traiter en V2.
- Le service d'auth est hébergé dans le même déploiement que PULSE (isolé dans `auth/`, appelé par HTTP) : il partage donc la même base et la même disponibilité.
- Sur les déploiements *preview* Vercel, la protection d'accès de Vercel peut bloquer l'appel du service vers `AUTH_SERVICE_URL` (voir `docs/deploiement.md`).
