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
import { router, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

type TabName = 'dashboard' | 'projects' | 'progress' | 'profile';

interface TabDefinition {
  name: TabName;
  href: Href;
  label: string;
  icon: LucideIcon;
}

/** Única definición de las pestañas: la usan las pestañas y la barra de las pantallas de detalle. */
const TABS: readonly TabDefinition[] = [
  { name: 'dashboard', href: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { name: 'projects', href: '/projects', label: 'Proyectos', icon: FolderOpen },
  { name: 'progress', href: '/progress', label: 'Progreso', icon: TrendingUp },
  { name: 'profile', href: '/profile', label: 'Perfil', icon: UserRound },
];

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
        {TABS.map((tab) => (
          <TabTrigger asChild href={tab.href} key={tab.name} name={tab.name}>
            <TabBarItem icon={tab.icon} label={tab.label} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

interface AppBottomBarProps {
  /** Pestaña que se marca como activa (las pantallas de detalle pertenecen a Proyectos). */
  activeTab?: TabName;
}

/**
 * La misma barra inferior, para las pantallas apiladas encima de las pestañas
 * (proyecto, análisis, corrección, versiones). Al tocar una pestaña se cierran las
 * pantallas apiladas y se vuelve a esa pestaña, sin pulsar "atrás" varias veces.
 */
export function AppBottomBar({ activeTab = 'projects' }: AppBottomBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, styles.row, { paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      {TABS.map((tab) => (
        <TabBarItem
          icon={tab.icon}
          isFocused={tab.name === activeTab}
          key={tab.name}
          label={tab.label}
          onPress={() => router.dismissTo(tab.href)}
        />
      ))}
    </View>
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
  row: {
    flexDirection: 'row',
  },
  item: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.xs,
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
