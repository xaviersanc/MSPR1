# Déploiement : Supabase + Vercel

Procédure à faire **une fois** par M1. Aucune clé n'est versionnée.

## 1. Supabase (base PostgreSQL)

1. https://supabase.com > *New project* (région UE, ex. Paris/Frankfurt). Noter le mot de passe de la base (gestionnaire de mots de passe, pas dans Git).
2. **SQL Editor** > coller `db/schema.sql` > *Run*. Le script est rejouable.
3. **Project Settings > API** : relever
   - *Project URL* → `SUPABASE_URL`
   - clé **secrète** `sb_secret_...` (ex-`service_role`) → `SUPABASE_SECRET_KEY` (secrète : serveur uniquement, ne jamais la mettre dans une variable `NEXT_PUBLIC_*`, ni dans Git, ni dans le chat d'équipe en clair).
4. En local : `cp .env.example .env.local`, renseigner `SUPABASE_URL` et `SUPABASE_SECRET_KEY`, puis `npm run db:seed` (charge HAC-DATA-001, mots de passe de démo hachés en bcrypt).
5. Contrôle : *Table Editor* doit montrer 6 users, 10 goals, 6 challenges... et l'*Authentication > Policies* doit indiquer RLS activé sur chaque table, sans policy.

Repartir de zéro (dev uniquement) : exécuter `db/reset.sql`, puis `db/schema.sql`, puis `npm run db:seed`.

## 2. Vercel (hébergement)

1. https://vercel.com > *Add New > Project* > importer le dépôt GitHub. Framework détecté : Next.js (config dans `vercel.json`, région `cdg1` Paris).
2. **Environment Variables** (cocher Production **et** Preview) :

   | Variable | Valeur |
   |---|---|
   | `SUPABASE_URL` | URL du projet Supabase |
   | `SUPABASE_SECRET_KEY` | clé secrète `sb_secret_...` |
   | `AUTH_SERVICE_URL` | URL publique du déploiement (ex. `https://pulse-xxx.vercel.app`) |

3. *Deploy*. `main` déploie en production, chaque PR obtient une URL de preview.
4. Une fois l'URL connue, mettre à jour `AUTH_SERVICE_URL` puis *Redeploy*.

## 3. Vérification

- `GET https://<url>/api/health` → `{"status":"ok","database":"up"}`. Un `503 {"status":"degraded"}` signifie variables manquantes/erronées ou schéma non appliqué.
- Les logs Vercel (*Logs*) ne doivent contenir ni mot de passe ni token.

## 4. Interrupteur du 503 (REC-04)

Commande : `npm run auth:503 -- on` (indisponible), `-- off` (normal), `-- status`. Elle agit sur la table `app_settings`, ligne `auth_service_unavailable`, sans redéploiement : le service d'auth répond alors `503 AUTH_SERVICE_UNAVAILABLE`, et PULSE affiche son message d'indisponibilité. Sans le CLI, modifier la valeur dans *Table Editor* ou en SQL :
`update app_settings set value = 'true', updated_at = now() where key = 'auth_service_unavailable';`


## 5. Points d'attention

- **`AUTH_SERVICE_URL` et previews** : PULSE appelle le service d'auth par HTTP sur cette URL. Mettre l'URL de production stable. Les URL *preview* sont protégées par défaut (Vercel Authentication) : un appel serveur vers une preview recevrait une page de connexion Vercel, donc un 503. Sur une preview, pointer `AUTH_SERVICE_URL` vers la production, ou désactiver la protection pour les previews.

- Supabase gratuit : le projet se met en pause après ~7 jours d'inactivité. Le réveiller (dashboard) avant la recette et la soutenance.
- `service_role` contourne le RLS : toute route API doit contrôler rôle et propriété côté code.
- Vercel gratuit (Hobby) : les fonctions ont un timeout court, suffisant pour V1.
