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

  if (status === 'loading') {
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
