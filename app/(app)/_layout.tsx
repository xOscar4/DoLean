import { Stack, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/shared/theme';
import { AppBottomBar } from '@/widgets/app-navigation';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const segments = useSegments();
  // Las pestañas ya dibujan su barra; en las pantallas de detalle se añade la misma.
  const inTabs = (segments as string[]).includes('(tabs)');

  return (
    <View style={styles.root}>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerShown: false,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="projects/[id]"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="analyses/[id]"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="corrections/[analysisId]"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="versions/[audioFileId]"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        />
      </Stack>
      {inTabs ? null : <AppBottomBar />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
  },
});
