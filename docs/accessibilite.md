# Accessibilité de l'espace utilisateur (M3)

Mesure du 4 décembre 2026, sur l'espace utilisateur servi par Next (`npm run build` puis `npm start`), vraie base Supabase, compte d'Alex (`usr-10027`). La mesure date d'avant le branchement des routes de M2 (PR #40, #42) : F2 à F5 tournaient alors sur des données simulées, avec le même affichage. À rejouer sur la version finale avant la soutenance.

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
| Accueil `/espace` | 0 | 0 | 24 / 37 |
| Objectifs | 0 | 0 | 31 / 59 |
| Défis | 0 | 0 | 28 / 42 |
| Progression | 0 | 0 | 27 / 51 |
| Préférences | 0 | 0 | 29 / 41 |

| Contrôle | Résultat |
|---|---|
| Ordre au clavier sur la connexion : e-mail → mot de passe → « Se connecter » | OK |
| Envoi du formulaire de connexion avec Entrée | OK |
| « Enregistrer les modifications » (préférences) atteint au clavier | OK |
| Aucun débordement horizontal à 375 px sur les 5 écrans | OK |
| Cibles tactiles d'au moins 44 px (`TAP` dans `mobile/src/theme.js`) | OK, par construction |

## Corrections faites pendant la mesure

| Problème relevé par axe | Correction |
|---|---|
| Pastille d'initiales (en-tête) : blanc sur `#1FA79E`, contraste 2,96:1 | Fond `#177C75` (`tealStrong`) : contraste supérieur à 4,5:1 |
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
- À rejouer quand F2 à F5 seront branchés sur les routes de M2.
