# L7 – Bilan de version et recommandations PULSE V2

> Responsable : M4 (voir `TODO.md`), avec toute l'équipe. Peut être intégré au support L8.
> Pré-rempli le 2026-11-25 avec les limites **assumées dès le cadrage** (L1). Le retour d'expérience, la dette constatée et les écarts de recette sont à compléter à l'itération 4.

## Retour d'expérience

<!-- Itération 4 : ce qui a marché, ce qui a coincé (estimations de L2 contre le réel), ce qu'on referait autrement. -->

## Dette technique identifiée

<!-- Itération 4 : à alimenter depuis les revues de code et L6 (anomalies non critiques laissées ouvertes). -->

## Limites de PULSE V1

Limites choisies et documentées dès le cadrage :

| Limite | Pourquoi en V1 | Source |
|---|---|---|
| Pas de renouvellement de jeton : la session expire au bout d'une heure | Non demandé par HAC-API-001 §9 | L1 H7 |
| Le passage d'une participation à COMPLETED n'est pas géré (seules les données fournies en contiennent) | Aucune règle ne le définit | L1 A5, H6 |
| Le statut d'un défi est saisi par l'admin, jamais déduit des dates | Données de référence aux dates passées | L1 A3, H5 |
| Un défi CLOSED n'est plus modifiable, même pour le rouvrir | Écran de référence HAC-UX-001 p. 10 | L1 A7 |
| Stockage simple, sans modèle de données cible | Persistance cible renvoyée en V2 | Cahier des charges §3.6 |
| Le simulateur n'est pas un IAM (mots de passe de démonstration, pas de MFA, pas de gestion de comptes) | Hors périmètre V1 | HAC-API-001 §9 |
| Pas de suppression de défi | Non demandé (RG-ADM-02 : créer et modifier) | L1 §7 |
<!-- Ajouter : écarts de recette restants (L6 §7), contenus admin si non réalisés. -->

## Recommandations V2 (architecture, persistance, données, services, frontend)

Thèmes imposés par le cahier des charges (§5.7) ; contenu à préciser après la recette.

- **Architecture applicative** : <!-- ex. séparer nettement couches métier / accès aux données / routes, à partir des modules de `pulse/domain/` -->
- **Persistance et modélisation des données** : <!-- modèle relationnel cible, place éventuelle de MongoDB, migrations versionnées -->
- **Organisation des services et API** : <!-- contrat OpenAPI des API PULSE, comme HAC-API-001 pour l'authentification -->
- **Évolution du frontend** : <!-- composants, accessibilité mesurée, tests d'interface -->
- **Qualité** (préparation de V3) : <!-- tests automatisés plus larges, recette rejouable en CI, Docker -->
