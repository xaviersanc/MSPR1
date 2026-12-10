// Garde-fou de la charte : toute retouche des couleurs de theme.js qui ferait passer une paire
// texte / fond sous le seuil WCAG AA (4,5:1 pour le texte, 3:1 pour les composants) fait échouer ce test.
// On lit le fichier sans l'importer : theme.js dépend de react-native, absent de node:test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = readFileSync(new URL('../theme.js', import.meta.url), 'utf8');
const colors = Object.fromEntries([...source.matchAll(/(\w+):\s*'(#[0-9A-Fa-f]{6})'/g)].map((m) => [m[1], m[2]]));

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [hi, lo] = [luminance(colors[a]), luminance(colors[b])].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_ON_SURFACES = ['text', 'muted', 'tealStrong', 'blueStrong', 'greenStrong', 'orangeStrong', 'redStrong', 'greyStrong'];
const SURFACES = ['page', 'surface', 'subtle'];

test('les couleurs de la charte sont lues dans theme.js', () => {
  for (const k of [...TEXT_ON_SURFACES, ...SURFACES, 'onDark', 'borderInput', 'focus']) {
    assert.ok(colors[k], `couleur absente de theme.js : ${k}`);
  }
});

test('texte sur papier, fiche et sable : au moins 4,5:1 (WCAG AA)', () => {
  for (const fg of TEXT_ON_SURFACES) {
    for (const bg of SURFACES) {
      assert.ok(ratio(fg, bg) >= 4.5, `${fg} sur ${bg} : ${ratio(fg, bg).toFixed(2)}:1`);
    }
  }
});

test('texte blanc sur bouton principal : au moins 4,5:1', () => {
  assert.ok(ratio('onDark', 'tealStrong') >= 4.5, `blanc sur tealStrong : ${ratio('onDark', 'tealStrong').toFixed(2)}:1`);
});

test('texte sur les fonds de message (alertes) : au moins 4,5:1', () => {
  for (const [fg, bg] of [['tealStrong', 'tealBg'], ['greenStrong', 'greenBg'], ['orangeStrong', 'orangeBg'], ['redStrong', 'redBg'], ['blueStrong', 'blueBg'], ['text', 'tealBg']]) {
    assert.ok(ratio(fg, bg) >= 4.5, `${fg} sur ${bg} : ${ratio(fg, bg).toFixed(2)}:1`);
  }
});

test('trait des champs et anneau de focus : au moins 3:1 (WCAG 1.4.11)', () => {
  for (const bg of ['page', 'surface']) {
    assert.ok(ratio('borderInput', bg) >= 3, `borderInput sur ${bg} : ${ratio('borderInput', bg).toFixed(2)}:1`);
    assert.ok(ratio('focus', bg) >= 3, `focus sur ${bg} : ${ratio('focus', bg).toFixed(2)}:1`);
  }
});
