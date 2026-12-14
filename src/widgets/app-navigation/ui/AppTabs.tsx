import {
  FolderOpen,
  LayoutDashboard,
  TrendingUp,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { forwardRef, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii } from '@/shared/theme';
import { AppText } from '@/shared/ui';

interface TabBarItemProps {
  label: string;
  icon: LucideIcon;
  isFocused?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: (event: GestureResponderEvent) => void;
}

const TabBarItem = forwardRef<View, TabBarItemProps>(function TabBarItem(
  { label, icon: Icon, isFocused = false, onPress, onLongPress },
  ref,
) {
  const focus = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    focus.set(withTiming(isFocused ? 1 : 0, { duration: 220 }));
  }, [focus, isFocused]);

  const iconWrapStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      focus.value,
      [0, 1],
      [colors.primaryTransparent, colors.primarySoft],
    ),
    transform: [{ scale: 1 + focus.value * 0.06 }],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: focus.value,
    transform: [{ scaleX: focus.value }],
  }));

  return (
    <Pressable
      ref={ref}
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      onLongPress={onLongPress}
      onPress={onPress}
      style={styles.item}
    >
      <Animated.View style={[styles.iconWrap, iconWrapStyle]}>
        <Icon color={isFocused ? colors.primary : colors.textMuted} size={21} />
      </Animated.View>
      <AppText
        color={isFocused ? colors.text : colors.textMuted}
        style={styles.label}
        variant="caption"
      >
        {label}
      </AppText>
      <Animated.View style={[styles.dot, dotStyle]} />
    </Pressable>
  );
});

export function AppTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs>
      <TabSlot />
      <TabList style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TabTrigger asChild href="/dashboard" name="dashboard">
          <TabBarItem icon={LayoutDashboard} label="Inicio" />
        </TabTrigger>
        <TabTrigger asChild href="/projects" name="projects">
          <TabBarItem icon={FolderOpen} label="Proyectos" />
        </TabTrigger>
        <TabTrigger asChild href="/progress" name="progress">
          <TabBarItem icon={TrendingUp} label="Progreso" />
        </TabTrigger>
        <TabTrigger asChild href="/profile" name="profile">
          <TabBarItem icon={UserRound} label="Perfil" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  item: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    justifyContent: 'center',
    paddingVertical: 2,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: 16,
    width: 62,
  },
  label: {
    fontWeight: '600',
  },
  dot: {
    backgroundColor: colors.primary,
    borderRadius: 2,
    height: 3,
    marginTop: 1,
    width: 14,
  },
});
