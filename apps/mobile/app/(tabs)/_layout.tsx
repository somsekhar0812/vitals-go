import { Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";
import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { colors } from "@/theme/colors";

const tabIcons: Record<string, AppIconName> = {
  home: "home",
  "find-care": "findCare",
  bookings: "bookings",
  "medical-locker": "locker",
  profile: "profile",
};

export default function TabLayout() {
  const compact = useWindowDimensions().width <= 520;

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarShowLabel: !compact,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: "500", marginTop: 2, marginBottom: 3 },
      tabBarStyle: {
        height: compact ? 62 : 72,
        paddingTop: compact ? 8 : 6,
        paddingBottom: compact ? 6 : 4,
        borderTopColor: colors.border,
        backgroundColor: colors.surface,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
      },
      tabBarItemStyle: { minHeight: compact ? 46 : 58 },
    }}>
      <Tabs.Screen name="home" options={{ title: "Home", tabBarAccessibilityLabel: "Home", tabBarIcon: ({ color }) => <AppIcon name={tabIcons.home} color={color} size={23} /> }} />
      <Tabs.Screen name="find-care" options={{ title: "Find Care", tabBarAccessibilityLabel: "Find Care", tabBarIcon: ({ color }) => <AppIcon name={tabIcons["find-care"]} color={color} size={23} /> }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings", tabBarAccessibilityLabel: "Bookings", tabBarIcon: ({ color }) => <AppIcon name={tabIcons.bookings} color={color} size={23} /> }} />
      <Tabs.Screen name="medical-locker" options={{ title: "Locker", tabBarAccessibilityLabel: "Medical Locker", tabBarIcon: ({ color }) => <AppIcon name={tabIcons["medical-locker"]} color={color} size={23} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarAccessibilityLabel: "Profile", tabBarIcon: ({ color }) => <AppIcon name={tabIcons.profile} color={color} size={23} /> }} />
    </Tabs>
  );
}
