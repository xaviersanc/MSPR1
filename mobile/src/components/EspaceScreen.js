// Gabarit des écrans de l'espace personnel : bandeau « données simulées » (tant que les routes
// F2 à F5 ne sont pas branchées) et rappel de confidentialité en pied d'écran.
import { Text, View } from 'react-native';
import { usingDemoData } from '../api';
import { colors, font, space } from '../theme';
import { Icon } from './Icon';
import { Screen } from './ui';

function DemoBanner() {
  if (!usingDemoData) return null;
  return (
    <View style={{ backgroundColor: colors.orangeBg, paddingVertical: 6, paddingHorizontal: space[3] }}>
      <Text style={{ color: colors.orangeStrong, fontSize: font.xs, textAlign: 'center' }}>
        Version de développement : les objectifs, défis et préférences sont simulés sur cet appareil en attendant les API métier.
      </Text>
    </View>
  );
}

export function EspaceScreen({ children, scrollRef }) {
  return (
    <Screen scrollRef={scrollRef} banner={<DemoBanner />}>
      {children}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], marginTop: space[4] }}>
        <Icon name="shield" size={14} color={colors.muted} />
        <Text style={{ color: colors.muted, fontSize: font.xs }}>Vos données restent personnelles : votre employeur n’y a pas accès.</Text>
      </View>
    </Screen>
  );
}
