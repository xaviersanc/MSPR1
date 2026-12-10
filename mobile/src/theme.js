// Charte graphique PULSE, refonte « éditorial chaleureux » (voir docs/decisions.md).
// Le logo HealthAI Coach reste la référence d'identité : son vert-teal est l'unique couleur d'accent,
// son hexagone et sa ligne de pouls sont les motifs. Papier crème, encre chaude, angles droits,
// ombres décalées sans flou : pas de cartes arrondies ni de fonds pastel.
//
// Règle : couleur « teal » = décor (filets, graduations, repères) ; « tealStrong » = texte et boutons
// (contraste WCAG AA >= 4,5:1 sur le papier). Les noms de couleurs historiques sont conservés pour
// que les écrans n'aient pas à changer ; seules leurs valeurs ont changé.
import { Platform } from 'react-native';

export const colors = {
  teal: '#00A890',          // vert-teal du logo : décor seulement (2,7:1 sur le papier)
  tealStrong: '#0B6E5F',    // 5,5:1
  tealHover: '#085349',
  tealBg: '#DDEFE9',
  navy: '#1E1B16',          // « encre » : ancien bleu nuit, désormais le noir chaud du texte
  navy2: '#3A352C',

  blue: '#0A3A8C', blueStrong: '#0A3A8C', blueBg: '#E6EBF5',   // bleu profond du logo, réservé aux liens et au focus
  green: '#2F7D5B', greenStrong: '#1E6A49', greenBg: '#DDEFE5',
  orange: '#B7791F', orangeStrong: '#855614', orangeBg: '#F3E6C9',
  red: '#C0553A', redStrong: '#A33C22', redBg: '#F4E3DC',
  grey: '#8C8473', greyStrong: '#5A5348', greyBg: '#EBE3D2',

  page: '#F6F1E7',          // papier
  surface: '#FBF8F1',       // fiches
  subtle: '#EBE3D2',        // sable : aplats discrets
  text: '#1E1B16',          // encre, 15,3:1
  muted: '#5A5348',         // 6,8:1
  onDark: '#FFFFFF',
  border: '#CFC5B0',        // filets
  borderInput: '#1E1B16',   // le trait sous les champs doit se voir : encre pleine
  focus: '#0A3A8C',
};

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 };
// Angles droits partout : l'hexagone du logo est la seule forme « adoucie » de la charte.
export const radius = { sm: 0, md: 0, lg: 0, pill: 0 };
export const font = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28, xxl: 40 };

// Titres en serif système (aucune police externe) ; texte courant en sans système.
// Pour un rendu identique sur tous les postes : embarquer une police libre via expo-font (voir docs).
export const fonts = {
  serif: Platform.select({
    web: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
    ios: 'Georgia',
    default: 'serif',
  }),
};

// Cible tactile minimale (WCAG 2.5.5 / recommandations iOS et Android).
export const TAP = 44;

// Points de rupture : mobile < 768 px | tablette 768–1023 px | ordinateur >= 1024 px.
export const BREAKPOINTS = { tablet: 768, desktop: 1024 };
export const CONTAINER = 1200;

// Tons des repères, statuts et barres : le décor (filet, graduation), le texte (AA) et un fond rarement utilisé.
export const tones = {
  blue: { decor: colors.blue, text: colors.blueStrong, bg: colors.blueBg },
  teal: { decor: colors.teal, text: colors.tealStrong, bg: colors.tealBg },
  green: { decor: colors.green, text: colors.greenStrong, bg: colors.greenBg },
  orange: { decor: colors.orange, text: colors.orangeStrong, bg: colors.orangeBg },
  red: { decor: colors.red, text: colors.redStrong, bg: colors.redBg },
  grey: { decor: colors.grey, text: colors.greyStrong, bg: colors.greyBg },
  navy: { decor: colors.navy, text: colors.navy, bg: colors.subtle },
};

// Ombre décalée, sans flou : réservée à ce qui est actif ou sélectionné (fiche détail, bouton principal).
export const hardShadow = (offset = 3, color = colors.navy) => ({ boxShadow: `${offset}px ${offset}px 0px ${color}` });
// Les cartes ordinaires n'ont plus d'ombre : un filet suffit.
export const shadow = {};
