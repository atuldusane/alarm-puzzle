import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { AlarmTabIcon, CalendarTabIcon, StopwatchTabIcon, WorldTabIcon } from '@/components/icons';
import { maxScale, useTheme } from '@/theme/theme';
import { space } from '@/theme/tokens';

type LabelProps = { color: unknown; position: string; children: string };

/**
 * Tab labels follow the text-size setting up to the numeric cap, then shrink to fit, so
 * "World clock" never truncates in a quarter of a 360dp screen.
 */
function TabLabel({ color, position, children }: LabelProps) {
  const { c } = useTheme();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={maxScale.numeric}
      style={[
        { fontSize: 13, fontWeight: '600', color: typeof color === 'string' ? color : c.textSecondary },
        position === 'below-icon' ? { marginTop: space.xxs } : { marginLeft: space.sm },
      ]}
    >
      {children}
    </Text>
  );
}

/** Four tabs at the bottom, labelled (MASTER §5). Settings live in the alarm editor; no settings tab. */
export default function TabsLayout() {
  const { c } = useTheme();
  const tint = (color: unknown) => (typeof color === 'string' ? color : c.textSecondary);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.textPrimary,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.separator, paddingTop: space.xxs },
        tabBarLabel: (props) => <TabLabel {...props} />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Alarms', tabBarIcon: ({ color }) => <AlarmTabIcon color={tint(color)} /> }}
      />
      <Tabs.Screen
        name="world"
        options={{ title: 'World clock', tabBarIcon: ({ color }) => <WorldTabIcon color={tint(color)} /> }}
      />
      <Tabs.Screen
        name="calendar"
        options={{ title: 'Calendar', tabBarIcon: ({ color }) => <CalendarTabIcon color={tint(color)} /> }}
      />
      <Tabs.Screen
        name="stopwatch"
        options={{ title: 'Stopwatch', tabBarIcon: ({ color }) => <StopwatchTabIcon color={tint(color)} /> }}
      />
    </Tabs>
  );
}
