// Espace personnel (KAN-63, KAN-65, KAN-70) : réservé aux sessions valides de rôle USER.
// Onglets en bas (téléphone comme grand écran), en-tête avec le nom et la déconnexion.
import { Redirect, Tabs } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { HexAvatar } from '../../components/Motifs';
import { ErrorScreen } from '../../components/ErrorScreen';
import { homeFor } from '../../session/routing';
import { SessionGate } from '../../session/SessionGate';
import { useSession } from '../../session/SessionProvider';
import { TAP, colors, font, fonts } from '../../theme';

export function ErrorBoundary({ retry }) {
  return <ErrorScreen retry={retry} />;
}

const TABS = [
  { name: 'index', title: 'Accueil', label: 'Mon espace', icon: 'home' },
  { name: 'objectifs', title: 'Objectifs', label: 'Mes objectifs', icon: 'target' },
  { name: 'defis', title: 'Défis', label: 'Défis collectifs', icon: 'flag' },
  { name: 'progression', title: 'Progression', label: 'Ma progression', icon: 'chart' },
  { name: 'preferences', title: 'Profil', label: 'Mes préférences', icon: 'user' },
];

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

function HeaderUser() {
  const { identity, logout } = useSession();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 12 }}>
      <HexAvatar size={34}>
        <Text style={{ color: colors.page, fontWeight: '700', fontSize: font.xs }}>{initials(identity.displayName)}</Text>
      </HexAvatar>
      <Pressable onPress={logout} accessibilityRole="button" accessibilityLabel={`Déconnexion de ${identity.displayName}`}
        style={{ minHeight: TAP, minWidth: TAP, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6 }}>
        <Icon name="logout" size={18} color={colors.text} />
        <Text style={{ color: colors.text, fontSize: font.sm, fontWeight: '600' }}>Déconnexion</Text>
      </Pressable>
    </View>
  );
}

function Brand() {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="PULSE, HealthAI Coach"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Image source={require('../../../assets/logo-emblem.png')} accessibilityElementsHidden aria-hidden
        style={{ width: 34, height: 33 }} resizeMode="contain" />
      <View>
        <Text style={{ color: colors.text, fontFamily: fonts.serif, fontWeight: '600', fontSize: font.lg, letterSpacing: 3 }}>PULSE</Text>
        <Text style={{ color: colors.muted, fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase' }}>HealthAI Coach</Text>
      </View>
    </View>
  );
}

export default function EspaceLayout() {
  const { status, identity, reason } = useSession();
  if (status === 'signedOut') return <Redirect href={reason ? `/connexion?raison=${reason}` : '/connexion'} />;
  if (status !== 'signedIn') return <SessionGate />;
  // L'espace personnel est celui du salarié ; l'admin est orienté vers son propre espace.
  if (identity.role !== 'USER') return <Redirect href={homeFor(identity)} />;

  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: colors.page, borderBottomWidth: 2, borderBottomColor: colors.navy, height: 64 },
      headerShadowVisible: false,
      headerTintColor: colors.text,
      headerTitle: () => <Brand />,
      headerRight: () => <HeaderUser />,
      tabBarActiveTintColor: colors.text,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontSize: font.xs, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
      tabBarStyle: { minHeight: 58, backgroundColor: colors.page, borderTopWidth: 2, borderTopColor: colors.navy },
      tabBarItemStyle: { borderTopWidth: 4, borderTopColor: 'transparent', marginTop: -2 },
      tabBarActiveBackgroundColor: colors.subtle,
      sceneStyle: { backgroundColor: colors.page },
    }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: `${t.label} – PULSE`,
          tabBarLabel: t.title,
          tabBarIcon: ({ color, size }) => <Icon name={t.icon} size={size ?? 22} color={color} />,
        }} />
      ))}
    </Tabs>
  );
}
