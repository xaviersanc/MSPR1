// Écran d'erreur générique (ErrorBoundary d'Expo Router) : jamais de détail technique
// (ACC-SEC-07), une action pour réessayer et une pour revenir à l'accueil.
import { router } from 'expo-router';
import { View } from 'react-native';
import { Alert, Button, Row, Screen } from './ui';

export function ErrorScreen({ retry }) {
  return (
    <Screen>
      <View style={{ marginTop: 32, gap: 16 }}>
        <Alert message={{ tone: 'error', title: 'Une erreur est survenue', text: 'Cet écran n’a pas pu s’afficher. Vos données ne sont pas en cause. Réessayez dans quelques instants.' }} />
        <Row>
          {retry ? <Button label="Réessayer" onPress={retry} /> : null}
          <Button label="Revenir à l’accueil" variant="ghost" onPress={() => router.replace('/')} />
        </Row>
      </View>
    </Screen>
  );
}
