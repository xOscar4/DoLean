import {
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';

import { AppProviders } from '@/app';
import { useAuth } from '@/entities/user';
import { colors } from '@/shared/theme';
import { BootScreen } from '@/widgets/boot-screen';

export const unstable_settings = {
  initialRouteName: 'index',
};

const screenOptions = {
  contentStyle: { backgroundColor: colors.background },
  headerShown: false,
} as const;

function RootNavigator() {
  const { status } = useAuth();
  // Fuentes de marca (ver `fonts` en el tema). Si fallan, la app sigue con la fuente del sistema.
  const [fontsLoaded, fontError] = useFonts({
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  if (status === 'loading' || (!fontsLoaded && !fontError)) {
    return <BootScreen />;
  }

  const isAuthenticated = status === 'authenticated';

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />

      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>

      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
