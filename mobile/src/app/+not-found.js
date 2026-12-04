// Page 404 : adresse inconnue dans l'application.
import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, EmptyState, Screen } from '../components/ui';

export default function NotFound() {
  return (
    <Screen>
      <View style={{ marginTop: 32 }}>
        <EmptyState icon="flag" title="Page introuvable"
          text="Cette page n’existe pas ou a été déplacée."
          action={<View style={{ marginTop: 12 }}><Button label="Revenir à l’accueil" onPress={() => router.replace('/')} /></View>} />
      </View>
    </Screen>
  );
}
