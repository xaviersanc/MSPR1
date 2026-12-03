// Racine de l'application : session partagée par tous les écrans, navigation en pile.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ErrorScreen } from '../components/ErrorScreen';
import { SessionProvider } from '../session/SessionProvider';
import { colors } from '../theme';

// Toute erreur d'affichage non prévue aboutit à un écran sobre, sans détail technique.
export function ErrorBoundary({ retry }) {
  return <ErrorScreen retry={retry} />;
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
        <Stack.Screen name="index" options={{ title: 'PULSE' }} />
        <Stack.Screen name="connexion" options={{ title: 'Connexion – PULSE' }} />
        <Stack.Screen name="espace" options={{ title: 'Mon espace – PULSE' }} />
        <Stack.Screen name="administration" options={{ title: 'Administration – PULSE' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Page introuvable – PULSE' }} />
      </Stack>
    </SessionProvider>
  );
}
