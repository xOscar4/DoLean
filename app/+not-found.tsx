import { router, type Href } from 'expo-router';
import { Compass } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/shared/theme';
import { AppText, Button, Screen } from '@/shared/ui';

export default function NotFoundRoute() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} padded>
      <View style={styles.container}>
        <View style={styles.icon}>
          <Compass color={colors.primary} size={30} />
        </View>

        <View style={styles.textBlock}>
          <AppText align="center" variant="title">
            Esta pantalla no existe
          </AppText>
          <AppText align="center" color={colors.textMuted} variant="body">
            La ruta que intentaste abrir no forma parte de DoLean o cambió de lugar.
          </AppText>
        </View>

        <Button
          fullWidth
          label="Volver al inicio"
          onPress={() => router.replace('/' as Href)}
          size="md"
          variant="primary"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    gap: 22,
    justifyContent: 'center',
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: 20,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  textBlock: {
    gap: 8,
    maxWidth: 320,
  },
});
