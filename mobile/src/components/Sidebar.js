// Navigation latérale de l'espace personnel sur ordinateur (>= 1024 px) : marque, cinq rubriques,
// utilisateur et déconnexion. Repliable en une colonne d'icônes ; le choix est mémorisé (navigateur).
// Sur téléphone et tablette, l'application garde les onglets du bas (voir espace/_layout.js).
//
// Accessibilité : <nav> étiqueté, rubrique courante annoncée (aria-current), noms accessibles conservés
// quand le menu est replié (les libellés ne sont masqués qu'à l'écran), bouton de repli avec état
// (aria-expanded), focus visible, cibles >= 44 px.
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { colors, font, fonts } from '../theme';
import { Icon } from './Icon';
import { HexAvatar } from './Motifs';

const KEY = 'pulse.menu.replie';
const WIDE = 248;
const NARROW = 76;

function readCollapsed() {
  try { return Platform.OS === 'web' && globalThis.localStorage?.getItem(KEY) === '1'; } catch { return false; }
}
function saveCollapsed(v) {
  try { if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, v ? '1' : '0'); } catch { /* stockage indisponible */ }
}

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const focusRing = { outlineStyle: 'solid', outlineWidth: 3, outlineColor: colors.focus, outlineOffset: -3 };

export function Sidebar({ tabs, identity, onLogout }) {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const pathname = usePathname();
  // Titre de l'onglet du navigateur : le navigateur de pile n'est pas actif sur ordinateur.
  useEffect(() => {
    const cur = tabs.find((t) => (t.name === 'index' ? pathname === '/espace' || pathname === '/espace/' : pathname === `/espace/${t.name}`));
    if (cur && Platform.OS === 'web' && globalThis.document) globalThis.document.title = `${cur.label} – PULSE`;
  }, [pathname, tabs]);
  const toggle = () => { setCollapsed((c) => { saveCollapsed(!c); return !c; }); };

  return (
    <View style={{ width: collapsed ? NARROW : WIDE, backgroundColor: colors.page, borderRightWidth: 2, borderRightColor: colors.navy }}>
      <View accessible accessibilityRole="header" accessibilityLabel="PULSE, HealthAI Coach"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 18, paddingBottom: 16, borderBottomWidth: 2, borderBottomColor: colors.navy,
          justifyContent: collapsed ? 'center' : 'flex-start' }}>
        <Image source={require('../../assets/logo-emblem.png')} accessibilityElementsHidden aria-hidden style={{ width: 38, height: 37 }} resizeMode="contain" />
        {!collapsed && (
          <View>
            <Text style={{ color: colors.text, fontFamily: fonts.serif, fontWeight: '600', fontSize: font.lg, letterSpacing: 3 }}>PULSE</Text>
            <Text style={{ color: colors.muted, fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase' }}>HealthAI Coach</Text>
          </View>
        )}
      </View>

      <View accessibilityRole="navigation" role="navigation" aria-label="Rubriques de votre espace" style={{ flex: 1, paddingVertical: 12 }}>
        {tabs.map((t) => {
          const href = t.name === 'index' ? '/espace' : `/espace/${t.name}`;
          const active = pathname === href || (t.name === 'index' && pathname === '/espace/');
          return (
            <Pressable key={t.name} onPress={() => router.navigate(href)} accessibilityRole="link" accessibilityLabel={t.label}
              aria-current={active ? 'page' : undefined}
              style={({ hovered, focused }) => [{
                minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: collapsed ? 0 : 20,
                justifyContent: collapsed ? 'center' : 'flex-start', borderLeftWidth: 5, borderLeftColor: active ? colors.teal : 'transparent',
                backgroundColor: active ? colors.subtle : hovered ? colors.surface : 'transparent',
              }, focused && focusRing]}>
              <Icon name={t.icon} size={22} color={colors.text} />
              {!collapsed && (
                <Text style={{ color: colors.text, fontSize: font.sm, fontWeight: active ? '800' : '600', letterSpacing: 1, textTransform: 'uppercase' }}>
                  {t.title}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, padding: collapsed ? 12 : 16, gap: 8, alignItems: collapsed ? 'center' : 'stretch' }}>
        <View accessible accessibilityLabel={`Connecté : ${identity.displayName}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <HexAvatar size={34}>
            <Text style={{ color: colors.page, fontWeight: '700', fontSize: font.xs }}>{initials(identity.displayName)}</Text>
          </HexAvatar>
          {!collapsed && <Text style={{ color: colors.text, fontSize: font.sm, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{identity.displayName}</Text>}
        </View>
        <Pressable onPress={onLogout} accessibilityRole="button" accessibilityLabel={`Déconnexion de ${identity.displayName}`}
          style={({ hovered, focused }) => [{ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6,
            justifyContent: collapsed ? 'center' : 'flex-start', backgroundColor: hovered ? colors.subtle : 'transparent' }, focused && focusRing]}>
          <Icon name="logout" size={18} color={colors.text} />
          {!collapsed && <Text style={{ color: colors.text, fontSize: font.sm, fontWeight: '600' }}>Déconnexion</Text>}
        </Pressable>
      </View>

      <Pressable onPress={toggle} accessibilityRole="button" aria-expanded={!collapsed}
        accessibilityLabel={collapsed ? 'Développer le menu' : 'Réduire le menu'}
        style={({ hovered, focused, pressed }) => [{
          minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start', gap: 10,
          paddingHorizontal: collapsed ? 0 : 20, borderTopWidth: 2, borderTopColor: colors.navy, backgroundColor: hovered ? colors.subtle : colors.page,
        }, pressed && { backgroundColor: colors.border }, focused && focusRing]}>
        <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={20} color={colors.text} />
        {!collapsed && <Text style={{ color: colors.muted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' }}>Réduire le menu</Text>}
      </Pressable>
    </View>
  );
}

