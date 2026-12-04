// Gabarit des écrans de l'espace personnel : rappel de confidentialité en pied d'écran.
import { Text, View } from 'react-native';
import { colors, font, space } from '../theme';
import { Icon } from './Icon';
import { Screen } from './ui';

export function EspaceScreen({ children, scrollRef }) {
  return (
    <Screen scrollRef={scrollRef}>
      {children}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], marginTop: space[4] }}>
        <Icon name="shield" size={14} color={colors.muted} />
        <Text style={{ color: colors.muted, fontSize: font.xs }}>Vos données restent personnelles : votre employeur n’y a pas accès.</Text>
      </View>
    </Screen>
  );
}
