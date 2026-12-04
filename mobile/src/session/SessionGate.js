// Affichage pendant la vérification de session, ou quand le service est indisponible.
import { ActivityIndicator, Text, View } from 'react-native';
import { Alert, Button, Screen } from '../components/ui';
import { LOGIN_MESSAGES } from '../lib/labels';
import { colors } from '../theme';
import { useSession } from './SessionProvider';

export function SessionGate() {
  const { status, retry } = useSession();
  if (status === 'unavailable') {
    return (
      <Screen>
        <View style={{ marginTop: 32, gap: 16 }}>
          <Alert message={LOGIN_MESSAGES.AUTH_SERVICE_UNAVAILABLE} />
          <Button label="Réessayer" onPress={retry} />
        </View>
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.page }}>
      <ActivityIndicator color={colors.tealStrong} />
      <Text accessibilityLiveRegion="polite" role="status" style={{ color: colors.muted }}>Chargement de votre espace…</Text>
    </View>
  );
}
