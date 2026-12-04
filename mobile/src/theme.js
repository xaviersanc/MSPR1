// Charte graphique PULSE (reprise de app/(pulse)/pulse.css et de la maquette validée).
// Règle : couleur « brand » = décor (aplats, bordures, barres) ; couleur « strong » = texte et
// boutons (contraste WCAG AA >= 4,5:1).
export const colors = {
  teal: '#1FA79E',
  tealStrong: '#177C75',
  tealHover: '#12625D',
  tealBg: '#EEF8F7',
  navy: '#0E2B3C',
  navy2: '#163447',

  blue: '#1687D2', blueStrong: '#1372B2', blueBg: '#EEF5FB',
  green: '#278B70', greenStrong: '#237B63', greenBg: '#EAF7F0',
  orange: '#BE842A', orangeStrong: '#946721', orangeBg: '#FFF6E5',
  red: '#C75A5A', redStrong: '#BD4040', redBg: '#FBEEEE',
  grey: '#8A99A6', greyStrong: '#5B6B78', greyBg: '#EEF2F5',

  page: '#F8FBFC',
  surface: '#FFFFFF',
  subtle: '#F3F7F9',
  text: '#0E2B3C',
  muted: '#5B6B78',
  onDark: '#FFFFFF',
  border: '#E3EAEE',
  borderInput: '#7D8E9B',
  focus: '#1372B2',
};

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };
export const font = { xs: 12, sm: 14, md: 16, lg: 20, xl: 24, xxl: 32 };

// Cible tactile minimale (WCAG 2.5.5 / recommandations iOS et Android).
export const TAP = 44;

// Points de rupture : mobile < 768 px | tablette 768–1023 px | ordinateur >= 1024 px.
export const BREAKPOINTS = { tablet: 768, desktop: 1024 };
export const CONTAINER = 1200;

// Tons des cartes, badges et barres.
export const tones = {
  blue: { decor: colors.blue, text: colors.blueStrong, bg: colors.blueBg },
  teal: { decor: colors.teal, text: colors.tealStrong, bg: colors.tealBg },
  green: { decor: colors.green, text: colors.greenStrong, bg: colors.greenBg },
  orange: { decor: colors.orange, text: colors.orangeStrong, bg: colors.orangeBg },
  red: { decor: colors.red, text: colors.redStrong, bg: colors.redBg },
  grey: { decor: colors.grey, text: colors.greyStrong, bg: colors.greyBg },
  navy: { decor: colors.navy, text: colors.navy, bg: colors.subtle },
};

export const shadow = {
  shadowColor: colors.navy,
  shadowOpacity: 0.06,
  shadowRadius: 4,
  shadowOffset: { width: 0, height: 1 },
  elevation: 1,
};
