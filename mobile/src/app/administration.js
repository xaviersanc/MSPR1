// Arrivée d'un FUNCTIONAL_ADMIN (P1). L'application est l'espace UTILISATEUR : l'administration
// des défis (F6, M4) reste sur le web (/admin), protégée côté serveur (REC-12, ACC-AUTH-15).
// Un USER qui ouvre cette adresse est renvoyé vers son espace.
import { Redirect } from 'expo-router';
import { Linking, View } from 'react-native';
import { Alert, Button, Card, H1, P, Row, Screen } from '../components/ui';
import { api } from '../api';
import { useSession } from '../session/SessionProvider';
import { SessionGate } from '../session/SessionGate';

export default function Administration() {
  const { status, identity, logout } = useSession();
  if (status === 'signedOut') return <Redirect href="/connexion" />;
  if (status !== 'signedIn') return <SessionGate />;
  if (identity.role !== 'FUNCTIONAL_ADMIN') return <Redirect href="/espace" />;

  return (
    <Screen>
      <View style={{ marginTop: 24, gap: 16 }}>
        <H1>Bonjour {identity.displayName.split(' ')[0]}</H1>
        <Card tone="blue">
          <Alert message={{ tone: 'info', title: 'Espace d’administration', text: 'L’administration des défis se fait depuis l’interface web de PULSE.' }} />
          <P muted size="sm">L’administration fonctionnelle ne donne aucun accès aux objectifs, préférences ou progressions individuelles.</P>
          <Row>
            <Button label="Ouvrir l’administration web" onPress={() => Linking.openURL(`${api.baseUrl}/admin`)}
              accessibilityHint="Ouvre le navigateur" />
            <Button label="Déconnexion" variant="ghost" icon="logout" onPress={logout} />
          </Row>
        </Card>
      </View>
    </Screen>
  );
}
