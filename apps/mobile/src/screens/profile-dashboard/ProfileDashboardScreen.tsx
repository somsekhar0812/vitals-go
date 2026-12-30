import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import type { Profile } from "@vitalsgo/contracts";
import { AppIcon } from "@/components/AppIcon";
import { colors } from "@/theme/colors";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import { profileInitials } from "./profile-dashboard.logic";
import { loadProfileOverview, type RecentBooking } from "./profile-dashboard.service";
import { styles } from "./profile-dashboard.styles";

type Overview = { guest: boolean; profile: Profile | null; booking: RecentBooking | null; bookingError: string | null };

const links = [
  { title: "Health card and QR", route: "/health-card-qr", icon: "healthCard" },
  { title: "Emergency information card", route: "/emergency-information-card", icon: "emergency" },
  { title: "Notifications", route: "/notifications", icon: "notifications" },
  { title: "Profile and preferences", route: "/traveler-profile-and-preferences", icon: "preferences" },
  { title: "Privacy", route: "/privacy", icon: "locker" },
  { title: "Help and account controls", route: "/help-account-controls", icon: "help" },
] as const;

export function ProfileDashboardScreen() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    loadProfileOverview(controller.signal)
      .then(setOverview)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Profile could not be loaded. Try again."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  const name = overview?.profile?.profile?.fullName?.trim() || null;
  const email = overview?.profile?.email ?? null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.heading}>Profile</Text>

        <View style={styles.identity}>
          <View accessibilityRole="image" accessibilityLabel="Profile avatar" style={styles.avatar}>
            <Text style={styles.initials}>{name ? profileInitials(name) : "V"}</Text>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.eyebrow}>Your account</Text>
            <Text numberOfLines={2} style={styles.name}>{name ?? "Your profile"}</Text>
            {email ? <Text numberOfLines={1} style={styles.email}>{email}</Text> : null}
            {loading ? <Text style={styles.loading}>Loading account…</Text> : null}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          </View>
        </View>

        <View style={styles.bookingCard}>
          <Text style={styles.sectionLabel}>Recent appointment</Text>
          {loading ? <Text style={styles.emptyText}>Checking your booking history…</Text> : null}
          {!loading && overview?.booking ? <Pressable accessibilityRole="button" accessibilityLabel="Open recent appointment" onPress={() => router.push({ pathname: "/appointment-detail/[appointmentId]", params: { appointmentId: overview.booking!.id } })}>
            <Text style={styles.bookingName}>{overview.booking.doctorName}</Text>
            <Text style={styles.bookingMeta}>{overview.booking.hospital.name} · {overview.booking.hospital.city}</Text>
            <Text style={styles.bookingMeta}>{dateLabel(overview.booking.date)} · {overview.booking.startTime}</Text>
            <Text style={styles.badge}>{overview.booking.status}</Text>
          </Pressable> : null}
          {!loading && !error && overview?.bookingError ? <>
            <Text accessibilityRole="alert" style={styles.error}>{overview.bookingError}</Text>
            <Pressable accessibilityRole="button" onPress={() => setRetry((value) => value + 1)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Retry</Text></Pressable>
          </> : null}
          {!loading && !error && overview && !overview.booking && !overview.bookingError ? <>
            <Text style={styles.emptyText}>No recent bookings. Your appointment history will appear here.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/find-care")} style={styles.primaryButton}><Text style={styles.primaryText}>Book an appointment</Text></Pressable>
            {overview.guest ? <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={styles.secondaryButton}><Text style={styles.secondaryText}>Sign in to view booking history</Text></Pressable> : null}
          </> : null}
        </View>

        <View style={styles.list}>
          {links.map((link, index) => <Pressable key={link.route} accessibilityRole="button" accessibilityLabel={link.title} onPress={() => router.push(link.route)} style={[styles.row, index === links.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={styles.rowIcon}><AppIcon name={link.icon} color={colors.primary} size={18} /></View>
            <Text style={styles.rowText}>{link.title}</Text>
            <AppIcon name="chevron" color={colors.muted} size={18} />
          </Pressable>)}
        </View>
        {error ? <Pressable accessibilityRole="button" onPress={() => setRetry((value) => value + 1)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Retry loading profile</Text></Pressable> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
