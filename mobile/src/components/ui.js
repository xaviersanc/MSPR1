// Composants visuels communs de l'application (KAN-63), repris du front web et de la maquette.
// Purement présentationnels : aucun appel réseau ici.
//
// Accessibilité (KAN-73) : rôles (header, button, link, alert, progressbar, radio, switch),
// états (disabled, busy, checked, selected), libellés explicites, cibles tactiles >= 44 px,
// textes jamais portés par la couleur seule, annonces des messages aux lecteurs d'écran.
import { useEffect } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Switch, Text,
  TextInput, View, useWindowDimensions,
} from 'react-native';
import { BADGE, LABELS, percent } from '../lib/labels';
import { BREAKPOINTS, CONTAINER, TAP, colors, font, fonts, hardShadow, space, tones } from '../theme';
import { Icon } from './Icon';
import { Hex, Ticks } from './Motifs';

// ------------------------------------------------------------------ mise en page
export function useLayout() {
  const { width } = useWindowDimensions();
  return { width, isTablet: width >= BREAKPOINTS.tablet, isDesktop: width >= BREAKPOINTS.desktop };
}

// Écran défilant, centré et limité en largeur sur grand écran.
export function Screen({ children, scrollRef, banner }) {
  return (
    <ScrollView ref={scrollRef} style={styles.screen} contentContainerStyle={styles.screenContent}
      keyboardShouldPersistTaps="handled">
      {banner}
      <View style={styles.container}>{children}</View>
    </ScrollView>
  );
}

// Grille responsive : `columns` colonnes à partir de la tablette, une seule sur téléphone.
export function Grid({ columns = 2, minWidth = BREAKPOINTS.tablet, gap = space[4], children, style }) {
  const { width } = useWindowDimensions();
  const cols = width >= minWidth ? columns : 1;
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2 }, style]}>
      {items.map((child, i) => (
        <View key={child.key ?? i} style={{ width: `${100 / cols}%`, paddingHorizontal: gap / 2, marginBottom: gap }}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Row({ children, between = false, style, wrap = true }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: wrap ? 'wrap' : 'nowrap' },
      between && { justifyContent: 'space-between' }, style]}>
      {children}
    </View>
  );
}

// ------------------------------------------------------------------ texte
export function H1({ children, style }) {
  const { isTablet } = useLayout();
  return <Text accessibilityRole="header" aria-level={1} style={[styles.h1, isTablet && styles.h1Wide, style]}>{children}</Text>;
}

// Petit intertitre en capitales espacées, au-dessus d'un titre.
export function Kicker({ children, style }) {
  return <Text style={[styles.kicker, style]}>{children}</Text>;
}
export function H2({ children, style }) {
  return <Text accessibilityRole="header" aria-level={2} style={[styles.h2, style]}>{children}</Text>;
}
export function H3({ children, style }) {
  return <Text accessibilityRole="header" aria-level={3} style={[styles.h3, style]}>{children}</Text>;
}
export function P({ children, muted = false, size = 'md', bold = false, style }) {
  return (
    <Text style={[styles.p, { fontSize: font[size] }, muted && { color: colors.muted }, bold && { fontWeight: '700' }, style]}>
      {children}
    </Text>
  );
}

export function PageHead({ title, subtitle, action, kicker }) {
  return (
    <View style={styles.pageHead}>
      <View style={{ flexShrink: 1, gap: space[1] }}>
        {kicker ? <Kicker>{kicker}</Kicker> : null}
        <H1>{title}</H1>
        {subtitle ? <P muted style={styles.lede}>{subtitle}</P> : null}
      </View>
      {action}
    </View>
  );
}

// ------------------------------------------------------------------ fiches
// Une fiche est un panneau à angles droits, cerné d'un filet. `tone` ajoute un filet de couleur en tête ;
// `selected` (ou `raised`) la fait ressortir par une ombre décalée sans flou, jamais par un flou ni un arrondi.
export function Card({ tone, children, style, selected = false, raised = false }) {
  const t = tone ? tones[tone] : null;
  return (
    <View style={[styles.card, t && { borderTopWidth: 3, borderTopColor: t.decor },
      (selected || raised) && styles.cardRaised, style]}>
      {children}
    </View>
  );
}

// Fiche entièrement cliquable (lien vers un autre écran).
// Nom accessible = texte visible de la fiche (WCAG 2.5.3) ; les icônes sont masquées.
export function LinkCard({ tone, onPress, children }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link"
      style={({ pressed, hovered, focused }) => [(hovered || focused) && !pressed && { transform: [{ translateX: -1 }, { translateY: -1 }] },
        focused && styles.focusRing]}>
      {({ hovered, pressed }) => <Card tone={tone} raised={hovered && !pressed}>{children}</Card>}
    </Pressable>
  );
}

// Ligne de registre : intitulé, grand chiffre en serif, lien d'action. Remplace les quatre cartes colorées du tableau de bord.
export function LedgerRow({ label, value, unit, link, onPress, small = false }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link"
      style={({ hovered, focused }) => [styles.ledgerRow, (hovered || focused) && { backgroundColor: colors.subtle }, focused && styles.focusRing]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.ledgerLabel}>{label}</Text>
        <Text style={[styles.ledgerValue, small && { fontSize: font.lg }]}>
          {value}{unit ? <Text style={styles.ledgerUnit}>{`  ${unit}`}</Text> : null}
        </Text>
      </View>
      <Text style={styles.ledgerLink}>{link}</Text>
    </Pressable>
  );
}

// ------------------------------------------------------------------ boutons et liens
// Boutons à angles droits, contour net, ombre décalée : le bouton « se pose » au survol et « s'enfonce » au clic.
const BUTTON = {
  primary: { bg: colors.tealStrong, fg: colors.onDark, border: colors.navy, shadow: colors.navy },
  secondary: { bg: colors.surface, fg: colors.tealStrong, border: colors.tealStrong, shadow: colors.tealStrong },
  ghost: { bg: colors.surface, fg: colors.navy, border: colors.navy, shadow: colors.navy },
  danger: { bg: colors.surface, fg: colors.redStrong, border: colors.redStrong, shadow: colors.redStrong },
};

export function Button({ label, onPress, variant = 'primary', size = 'md', disabled = false, busy = false, block = false,
  accessibilityLabel, accessibilityHint, icon }) {
  const v = BUTTON[variant];
  const inactive = disabled || busy;
  return (
    <Pressable onPress={onPress} disabled={inactive} accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label} accessibilityHint={accessibilityHint}
      aria-disabled={inactive} aria-busy={busy}
      style={({ pressed, hovered, focused }) => [
        styles.btn,
        size === 'sm' && styles.btnSm,
        block && { alignSelf: 'stretch' },
        { backgroundColor: v.bg, borderColor: v.border },
        !inactive && !pressed && hardShadow(hovered ? 4 : 3, v.shadow),
        hovered && !inactive && !pressed && { transform: [{ translateX: -1 }, { translateY: -1 }] },
        pressed && !inactive && { transform: [{ translateX: 2 }, { translateY: 2 }] },
        focused && styles.focusRing,
        inactive && { opacity: 0.6 },
      ]}>
      {busy ? <ActivityIndicator size="small" color={v.fg} /> : icon ? <Icon name={icon} size={18} color={v.fg} /> : null}
      <Text style={[styles.btnText, { color: v.fg }, size === 'sm' && { fontSize: font.sm }]}>{label}</Text>
    </Pressable>
  );
}

// Lien textuel (navigation interne).
export function TextLink({ label, onPress, accessibilityLabel }) {
  return (
    <Text onPress={onPress} accessibilityRole="link" accessibilityLabel={accessibilityLabel ?? label}
      style={styles.link} suppressHighlighting>
      {label}
    </Text>
  );
}

// ------------------------------------------------------------------ alertes
const ALERT = {
  success: { icon: 'check', ...tones.green },
  error: { icon: 'alert', ...tones.red },
  warning: { icon: 'alert', ...tones.orange },
  info: { icon: 'info', ...tones.blue },
};

// `message` = { tone, title, text } (voir labels.js). Erreurs : role=alert (annoncées tout de
// suite) ; confirmations : live region polie. Sur mobile, annonce explicite au lecteur d'écran.
export function Alert({ message, children }) {
  useEffect(() => {
    if (message && Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibility(`${message.title}. ${message.text}`);
    }
  }, [message]);
  if (!message) return null;
  const tone = ALERT[message.tone] ?? ALERT.info;
  const urgent = message.tone === 'error' || message.tone === 'warning';
  return (
    <View accessibilityRole={urgent ? 'alert' : 'summary'} role={urgent ? 'alert' : 'status'}
      accessibilityLiveRegion={urgent ? 'assertive' : 'polite'} aria-live={urgent ? 'assertive' : 'polite'}
      style={[styles.alert, { backgroundColor: tone.bg, borderColor: tone.decor }]}>
      <Icon name={tone.icon} size={20} color={tone.text} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.alertTitle, { color: tone.text }]}>{message.title}</Text>
        <Text style={styles.p}>{message.text}</Text>
        {children}
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ badges de statut
export function StatusBadge({ kind, status, label }) {
  const text = label ?? { goal: LABELS.goalStatus, challenge: LABELS.challengeStatus, participation: LABELS.participationStatus }[kind]?.[status] ?? status;
  const tone = tones[BADGE[kind]?.[status] ?? 'grey'];
  // Un hexagone (le logo) et un mot : l'état est lu au texte, la couleur ne fait que l'appuyer.
  return (
    <View style={styles.badge}>
      <Hex size={10} color={tone.text} />
      <Text style={[styles.badgeText, { color: tone.text }]}>{text}</Text>
    </View>
  );
}

// ------------------------------------------------------------------ progression
export function ProgressBar({ current, target, tone = 'teal', label }) {
  const pct = percent(current, target);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${label} : ${pct} %`}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={styles.progress}>
      <Ticks pct={pct} color={tones[tone]?.text ?? colors.tealStrong} />
    </View>
  );
}

export function ProgressMeta({ left, right }) {
  return (
    <Row between wrap={false}>
      <View style={{ flexShrink: 1 }}>{typeof left === 'string' ? <P size="sm">{left}</P> : left}</View>
      {typeof right === 'string' ? <P size="sm" bold>{right}</P> : right}
    </Row>
  );
}

// ------------------------------------------------------------------ états vides et chargement
export function EmptyState({ icon = 'target', title, text, action, inline = false }) {
  return (
    <Card style={[inline ? styles.emptyInline : styles.empty]}>
      <Icon name={icon} size={inline ? 28 : 40} color={colors.teal} />
      <View style={{ flex: inline ? 1 : undefined, alignItems: inline ? 'flex-start' : 'center', gap: space[1] }}>
        <H3 style={!inline && { textAlign: 'center' }}>{title}</H3>
        <P muted size="sm" style={!inline && { textAlign: 'center' }}>{text}</P>
        {action}
      </View>
    </Card>
  );
}

export function LoadingCard({ label = 'Chargement…' }) {
  return (
    <Card style={{ alignItems: 'center', gap: space[3], paddingVertical: space[8] }}>
      <ActivityIndicator color={colors.tealStrong} accessibilityLabel={label} />
      <Text accessibilityLiveRegion="polite" role="status" style={[styles.p, { color: colors.muted, fontSize: font.sm }]}>{label}</Text>
    </Card>
  );
}

export function PrivacyNote() {
  return (
    <View style={styles.privacy} accessible accessibilityLabel="Confidentialité : votre employeur n’accède pas à vos données individuelles.">
      <View style={{ marginTop: 5 }}><Hex size={13} color={colors.tealStrong} ring /></View>
      <Text style={[styles.p, { fontSize: font.sm, flex: 1 }]}>
        <Text style={{ fontWeight: '700' }}>Confidentialité. </Text>Votre employeur n’accède pas à vos données individuelles.
      </Text>
    </View>
  );
}

// Paire libellé / valeur (liste de définitions).
export function DefinitionList({ items }) {
  return (
    <View style={{ gap: space[3] }}>
      {items.filter(Boolean).map(([term, value]) => (
        <View key={term} accessible accessibilityLabel={`${term} : ${value}`}>
          <P size="xs" muted bold style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>{term}</P>
          <P bold>{value}</P>
        </View>
      ))}
    </View>
  );
}

// ------------------------------------------------------------------ formulaires
// Champ : libellé, astérisque d'obligation, aide ou erreur au plus près du champ.
export function Field({ label, required = false, error, hint, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label} aria-hidden>
        {label}{required ? <Text style={{ color: colors.redStrong }}> *</Text> : null}
      </Text>
      {children}
      {hint && !error ? <P size="sm" muted>{hint}</P> : null}
      {error ? (
        <View style={styles.fieldError} accessibilityLiveRegion="polite">
          <Icon name="alert" size={16} color={colors.redStrong} />
          <Text style={styles.fieldErrorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

// Champ texte : le libellé, l'obligation et l'erreur sont lus avec le champ.
export function Input({ label, required = false, error, style, ...props }) {
  const a11y = `${label}${required ? ', obligatoire' : ''}${error ? `. Erreur : ${error}` : ''}`;
  return (
    <TextInput accessibilityLabel={a11y} aria-invalid={Boolean(error)} placeholderTextColor={colors.grey}
      style={[styles.input, error && { borderBottomColor: colors.redStrong, backgroundColor: colors.redBg }, style]} {...props} />
  );
}

// Choix dans une liste fermée (remplace le <select> du web) : groupe de boutons radio.
export function ChoiceGroup({ label, required = false, error, options, value, onChange }) {
  return (
    <Field label={label} required={required} error={error}>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choices}>
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio"
              aria-checked={checked} accessibilityLabel={o.label}
              style={[styles.choice, checked && styles.choiceOn]}>
              <Text style={[styles.choiceText, checked && { color: colors.onDark }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

// Interrupteur : le libellé visible est porté par le Switch lui-même (rôle switch, état coché).
export function SwitchRow({ label, value, onChange }) {
  return (
    <View style={styles.switchRow}>
      <Text style={styles.p} aria-hidden onPress={() => onChange(!value)}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.tealStrong, false: colors.grey }}
        thumbColor={colors.surface} accessibilityLabel={label} />
    </View>
  );
}

// Bloc de confirmation avant une action irréversible ou sensible.
export function Confirm({ title, text, confirmLabel, onConfirm, onCancel, busy, danger = false }) {
  return (
    <View style={styles.confirm} accessibilityRole="none">
      <H3>{title}</H3>
      <P size="sm" muted>{text}</P>
      <Row>
        <Button label={confirmLabel} variant={danger ? 'danger' : 'primary'} size="sm" onPress={onConfirm} busy={busy} />
        <Button label="Annuler" variant="ghost" size="sm" onPress={onCancel} />
      </Row>
    </View>
  );
}

// ------------------------------------------------------------------ styles
// Charte « éditorial chaleureux » : angles droits, filets, ombres décalées, titres en serif.
const rule = { borderBottomWidth: 1, borderBottomColor: colors.border };
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  screenContent: { paddingBottom: space[10] },
  container: { width: '100%', maxWidth: CONTAINER, alignSelf: 'center', padding: space[4], gap: space[5] },
  pageHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: space[3], marginTop: space[3], paddingBottom: space[3], borderBottomWidth: 2, borderBottomColor: colors.navy },

  kicker: { fontSize: font.xs, fontWeight: '700', letterSpacing: 1.6, textTransform: 'uppercase', color: colors.tealStrong },
  h1: { fontFamily: fonts.serif, fontSize: 32, fontWeight: '600', color: colors.text, lineHeight: 36, letterSpacing: -0.3 },
  h1Wide: { fontSize: 44, lineHeight: 48 },
  h2: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '600', color: colors.text, lineHeight: 28 },
  h3: { fontFamily: fonts.serif, fontSize: 18, fontWeight: '600', color: colors.text, lineHeight: 24 },
  p: { fontSize: font.md, color: colors.text, lineHeight: 22 },
  lede: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 27 },
  link: { color: colors.tealStrong, fontWeight: '700', textDecorationLine: 'underline', fontSize: font.sm, minHeight: 24 },

  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: space[4], gap: space[3] },
  cardRaised: { borderColor: colors.navy, borderWidth: 2, ...hardShadow(4) },
  focusRing: { outlineStyle: 'solid', outlineWidth: 3, outlineColor: colors.focus, outlineOffset: 3 },

  ledgerRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], paddingHorizontal: space[1], minHeight: TAP, ...rule },
  ledgerLabel: { fontSize: font.xs, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase', color: colors.text },
  ledgerValue: { fontFamily: fonts.serif, fontSize: 32, fontWeight: '600', color: colors.text, lineHeight: 38 },
  ledgerUnit: { fontFamily: undefined, fontSize: font.sm, fontWeight: '500', color: colors.muted },
  ledgerLink: { color: colors.tealStrong, fontWeight: '700', textDecorationLine: 'underline', fontSize: font.sm },

  btn: { minHeight: TAP, paddingHorizontal: space[5], borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2] },
  btnSm: { paddingHorizontal: space[3] },
  btnText: { fontSize: font.md, fontWeight: '700' },

  alert: { flexDirection: 'row', gap: space[3], padding: space[4], borderLeftWidth: 5 },
  alertTitle: { fontFamily: fonts.serif, fontSize: font.md + 1, fontWeight: '700' },

  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  badgeText: { fontSize: font.xs, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' },

  progress: { height: 12, justifyContent: 'center' },

  empty: { alignItems: 'center', paddingVertical: space[8], gap: space[3] },
  emptyInline: { flexDirection: 'row', alignItems: 'center', gap: space[3] },

  privacy: { flexDirection: 'row', gap: space[2], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.border, alignItems: 'flex-start' },

  field: { gap: space[1], marginTop: space[3] },
  label: { fontSize: font.xs, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', color: colors.text },
  input: { minHeight: TAP, borderWidth: 0, borderBottomWidth: 2, borderBottomColor: colors.borderInput, paddingHorizontal: space[3], fontSize: font.md, color: colors.text, backgroundColor: colors.surface },
  fieldError: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  fieldErrorText: { color: colors.redStrong, fontSize: font.sm, fontWeight: '600', flexShrink: 1 },

  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  choice: { minHeight: TAP, paddingHorizontal: space[3], borderWidth: 2, borderColor: colors.navy, justifyContent: 'center', backgroundColor: colors.surface },
  choiceOn: { backgroundColor: colors.tealStrong },
  choiceText: { fontSize: font.sm, fontWeight: '600', color: colors.text },

  switchRow: { minHeight: TAP + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...rule },

  confirm: { gap: space[2], padding: space[4], backgroundColor: colors.subtle, borderWidth: 2, borderColor: colors.navy },
});
