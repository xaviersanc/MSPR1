# Maquette PULSE V1 (M3 · UI/UX)

Maquette responsive et charte graphique, dérivées de :

- **HAC-UX-001** : parcours P1 à P6, écrans de référence, couleurs relevées sur les écrans ;
- **HAC-PROD-001 §8** : principes UX ;
- **HAC-API-001 §6-8** : messages d'erreur d'authentification ;
- **HAC-ACC-001** : critères d'acceptation ;
- **HAC-DATA-001** : données (persona Alex Martin, admin Léa Bernard).

Elle ne contient ni JavaScript, ni CDN, ni police externe, ni donnée réelle.

## Ouvrir

Ouvrir `index.html` dans un navigateur : c'est la planche qui montre chaque écran en 1440 / 768 / 390 px.
Pour servir la maquette en local :

```bash
python -m http.server 8080   # puis http://localhost:8080
```

| Fichier | Contenu |
|---|---|
| `index.html` | Planche : tous les écrans à 3 tailles |
| `charte.html` | Charte graphique : couleurs, typo, composants, statuts, responsive, ton |
| `login.html` … `admin.html` | Écrans P1 à P6 |
| `etats.html` | Erreurs 400/401/403/503, session expirée, refus métier, états vides, chargement |
| `css/tokens.css` | Design tokens (source unique des valeurs) |
| `css/ui.css` | Composants et mise en page, mobile first |
| `figma-tokens.json` | Mêmes tokens au format DTCG (W3C), pour les variables Figma / Tokens Studio |

## Passer dans Figma

1. **Tokens** : importer `figma-tokens.json` avec le plugin *Tokens Studio*, ou via l'import de variables de Figma s'il est disponible sur le compte.
2. **Écrans** : ouvrir chaque écran dans Chrome et le capturer avec l'extension *html.to.design*, en 1440, 768 puis 390 px de large. On obtient des calques éditables.

## Choix à valider en équipe

- **Contrastes** : les textes et boutons utilisent des teintes foncées (`*-strong`). En effet, le blanc sur le vert-teal du logo (#00A890 aujourd’hui, #1FA79E sur les écrans de référence) ne fait que 2,7 à 2,97:1, ce qui est sous le seuil WCAG AA. Le teal d'origine reste utilisé pour le décor.
- **Statuts** : les libellés sont affichés en français (Ouvert, À venir, Terminé…). Les codes `OPEN`/`UPCOMING`/… restent ceux de l'API.
- **Navigation mobile** : barre d'onglets en bas d'écran. Sur tablette et ordinateur, navigation dans la barre du haut.
- **Typographie** : pile de polices système, aucune police externe.
