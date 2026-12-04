// Espace personnel (KAN-63, KAN-65, KAN-70) : réservé aux sessions valides de rôle USER.
// Onglets en bas (téléphone comme grand écran), en-tête avec le nom et la déconnexion.
import { Redirect, Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { ErrorScreen } from '../../components/ErrorScreen';
import { homeFor } from '../../session/routing';
import { SessionGate } from '../../session/SessionGate';
import { useSession } from '../../session/SessionProvider';
import { TAP, colors, font } from '../../theme';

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
      <View aria-hidden
        style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.onDark, fontWeight: '700', fontSize: font.sm }}>{initials(identity.displayName)}</Text>
      </View>
      <Pressable onPress={logout} accessibilityRole="button" accessibilityLabel={`Déconnexion de ${identity.displayName}`}
        style={{ minHeight: TAP, minWidth: TAP, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6 }}>
        <Icon name="logout" size={18} color={colors.onDark} />
        <Text style={{ color: colors.onDark, fontSize: font.sm, fontWeight: '600' }}>Déconnexion</Text>
      </Pressable>
    </View>
  );
}

function Brand() {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="PULSE, HealthAI Coach">
      <Text style={{ color: colors.onDark, fontWeight: '800', fontSize: font.lg }}>PULSE</Text>
      <Text style={{ color: '#B8D5D2', fontSize: font.xs }}>HealthAI Coach</Text>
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
      headerStyle: { backgroundColor: colors.navy },
      headerTintColor: colors.onDark,
      headerTitle: () => <Brand />,
      headerRight: () => <HeaderUser />,
      tabBarActiveTintColor: colors.tealStrong,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontSize: font.xs, fontWeight: '600' },
      tabBarStyle: { minHeight: 56 },
      sceneStyle: { backgroundColor: colors.page },
    }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: `${t.label} – PULSE`,
          tabBarLabel: t.title,
          tabBarAccessibilityLabel: t.label,
          tabBarIcon: ({ color, size }) => <Icon name={t.icon} size={size ?? 22} color={color} />,
        }} />
      ))}
    </Tabs>
  );
}
