# Accessibilité de l'espace utilisateur (M3)

Mesure du 4 décembre 2026 (2e passe), sur `dev` au commit `cf7930d` : espace utilisateur servi par Next (`npm run build` puis `npm start`), vraie base Supabase, compte d'Alex (`usr-10027`). **F2 à F5 lisent les routes de M2** (PR #24, #40, #42) : plus aucune donnée simulée. La 1re passe, faite le même jour sur les données simulées, donnait aussi 0 violation.

## Méthode

- **Outil automatique** : axe-core 4.14 (règles WCAG 2.0 / 2.1, niveaux A et AA), lancé avec Playwright (Chromium) sur chaque écran.
- **Deux largeurs** : 375 px (mobile) et 1280 px (ordinateur).
- **Clavier** : parcours au clavier seul (Tab, Entrée), sans souris.
- **Débordement** : la page ne doit jamais défiler horizontalement.

## Résultats

| Écran | 375 px | 1280 px | Textes contrôlés en contraste (375 / 1280) |
|---|---|---|---|
| Connexion | 0 violation | 0 violation | 11 / 11 |
| Connexion avec erreurs (champs vides) | 0 | 0 | 13 / 13 |
| Accueil `/espace` | 0 | 0 | 25 / 36 |
| Objectifs | 0 | 0 | 30 / 58 |
| Défis | 0 | 0 | 29 / 43 |
| Progression | 0 | 0 | 28 / 50 |
| Préférences | 0 | 0 | 29 / 40 |

Total : **0 violation sur 14 états d'écran** (7 écrans × 2 largeurs).

| Contrôle | Résultat |
|---|---|
| Ordre au clavier sur la connexion : e-mail → mot de passe → « Se connecter » | OK |
| Envoi du formulaire de connexion avec Entrée | OK |
| « Enregistrer les modifications » (préférences) atteint au clavier | OK |
| Aucun débordement horizontal à 375 px sur les 5 écrans | OK (aussi constaté par l'audit du 04/12, 2e passe) |
| Cibles tactiles d'au moins 44 px (`TAP` dans `mobile/src/theme.js`) | OK, par construction |

## Corrections faites pendant la mesure

| Problème relevé par axe | Correction |
|---|---|
| Pastille d'initiales (en-tête) : blanc sur `#1FA79E`, contraste 2,96:1 | Refonte graphique du 06/12 : avatar hexagonal encre `#1E1B16` avec initiales papier `#F6F1E7` (15,3:1) ; couleurs de texte vérifiées par `mobile/src/__tests__/contraste.test.js` (4,5:1 mini, 3:1 pour les traits de champ et le focus) |
| Interrupteurs des préférences : `aria-checked` posé sur un élément sans rôle | Attribut retiré : l'interrupteur porte déjà son état (`role="switch"`) |
| Onglets, cartes de l'accueil, liste des défis, lien « Tout voir » : nom lu par le lecteur d'écran différent du texte visible (WCAG 2.5.3) | Le nom accessible reprend le texte affiché |

## Règles suivies dans le code

- Couleur « brand » réservée au décor ; texte et boutons en couleur « strong », contraste AA d'au moins 4,5:1 (`mobile/src/theme.js`).
- Chaque champ a un libellé visible et un nom accessible ; « obligatoire » est annoncé ; l'erreur est liée au champ (`aria-invalid`).
- États annoncés par `aria-*` (React Native Web) : `aria-checked`, `aria-pressed`, `aria-busy`, `aria-disabled`, `aria-valuenow` sur les barres de progression.
- Icônes décoratives masquées (`aria-hidden`), toujours accompagnées d'un texte.
- États vides explicites (jamais une erreur) et messages sans détail technique.

## Limites

- Mesure automatique et clavier seulement : pas de passe complète avec un lecteur d'écran (NVDA, VoiceOver, TalkBack).
- Pas encore de test sur un téléphone physique avec Expo Go.
- Mesure faite en lecture : les messages après une écriture (préférences enregistrées, objectif créé, défi rejoint) sont vérifiés en développement mais pas mesurés par axe sur la base commune.

## Rejouer la mesure

Script versionné : [`scripts/a11y-front.mjs`](../scripts/a11y-front.mjs). Playwright et axe-core sont installés pour la mesure sans être ajoutés aux dépendances du projet.

```bash
npm install --no-save playwright axe-core && npx playwright install chromium
npm run build && npm start          # dans un autre terminal
node scripts/a11y-front.mjs         # code de sortie 1 s'il reste une violation
```
