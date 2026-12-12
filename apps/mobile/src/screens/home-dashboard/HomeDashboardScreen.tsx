import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View, useWindowDimensions } from "react-native";
import * as SecureStore from "@/utils/secure-storage";
import { loadTravelPlan, type TravelPlan } from "@/screens/travel-profile/travel-profile-service";
import { AppIcon } from "@/components/AppIcon";
import { colors } from "@/theme/colors";
import { loadUpcomingAppointment, type UpcomingAppointment } from "./home-dashboard-service";
import { styles } from "./home-dashboard.styles";
import { BrandLogo } from "@/components/BrandLogo";

export function HomeDashboardScreen() {
  const [trip, setTrip] = useState<TravelPlan | null>(null);
  const [appointment, setAppointment] = useState<UpcomingAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [appointmentError, setAppointmentError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [guest, setGuest] = useState(false);
  const wide = useWindowDimensions().width >= 960;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setAppointmentError(null);
    const token = await SecureStore.getItemAsync("vitalsgo.accessToken").catch(() => null);
    setGuest(!token);
    const [tripResult, appointmentResult] = await Promise.allSettled([
      loadTravelPlan(),
      token ? loadUpcomingAppointment() : Promise.resolve(null)
    ]);
    setTrip(tripResult.status === "fulfilled" ? tripResult.value : null);
    if (appointmentResult.status === "fulfilled") setAppointment(appointmentResult.value);
    else setAppointmentError("Your appointments could not be loaded. Try again.");
    setLoading(false);
  }, []);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  const startSearch = () => {
    if (query.trim()) router.push({ pathname: "/(tabs)/find-care", params: { q: query.trim() } });
    else router.push("/(tabs)/find-care");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <BrandLogo size={30} />
          <View style={styles.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Notifications" hitSlop={4} onPress={() => router.push("/notifications")} style={styles.headerButton}>
              <AppIcon name="notifications" color={colors.primary} size={20} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Your profile" hitSlop={4} onPress={() => router.push("/(tabs)/profile")} style={styles.headerButton}>
              <AppIcon name="profile" color={colors.primary} size={20} />
            </Pressable>
          </View>
        </View>
        <Text accessibilityRole="header" style={styles.title}>Care for your journey</Text>

        <View style={wide ? styles.wideColumns : undefined}>
          <View style={wide ? styles.primaryColumn : undefined}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={trip ? `Travel plan from ${trip.currentCity} to ${trip.destination}. Edit plan` : "Add a current city and destination"}
              onPress={() => router.push("/travel-profile")}
              style={styles.locationCard}
            >
              <Text style={styles.locationLabel}>Travel plan · planning details</Text>
              <View style={styles.locationRow}>
                <Text numberOfLines={2} style={styles.locationValue}>{trip ? `${trip.currentCity}  →  ${trip.destination}` : "Add your city and destination"}</Text>
                <View style={styles.selectorButton}><Text style={styles.selectorLabel}>{trip ? "Edit" : "Add"}</Text></View>
              </View>
            </Pressable>

            <View style={styles.emergency}>
              <View style={styles.emergencyIcon}><AppIcon name="emergency" color={colors.primary} size={20} /></View>
              <View style={styles.emergencyCopy}>
                <Text style={styles.emergencyTitle}>Emergency help</Text>
                <Text style={styles.emergencyDescription}>VitalsGo does not dispatch emergency services. View local emergency guidance.</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Open emergency information" onPress={() => router.push("/sos-emergency")} style={styles.emergencyButton}>
                <Text style={styles.emergencyButtonText}>Open</Text>
              </Pressable>
            </View>

            <View style={styles.searchBox}>
              <Text style={styles.sectionTitle}>Find healthcare</Text>
              <View style={styles.searchRow}>
                <TextInput
                  accessibilityLabel="Search healthcare providers"
                  onChangeText={setQuery}
                  onSubmitEditing={startSearch}
                  placeholder="Hospital, doctor, or specialty"
                  placeholderTextColor={colors.muted}
                  returnKeyType="search"
                  style={styles.searchInput}
                  value={query}
                />
                <Pressable accessibilityRole="button" accessibilityLabel="Search care" onPress={startSearch} style={styles.searchButton}>
                  <Text style={styles.searchButtonText}>Search</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View style={[styles.quickActions, wide && styles.quickActionsWide]}>
            <Text style={styles.sectionTitle}>Quick links</Text>
            <View style={[styles.serviceGrid, wide && styles.serviceGridWide]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Find healthcare providers" onPress={() => router.push("/(tabs)/find-care")} style={[styles.serviceCard, wide && styles.serviceCardWide]}>
                <View style={[styles.serviceIcon, styles.tealIcon]}><AppIcon name="care" color={colors.primary} size={20} /></View>
                <Text style={styles.serviceTitle}>Find care</Text>
                <Text style={styles.serviceDescription}>Search facilities and specialties</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="View My Journey bookings" onPress={() => router.push("/(tabs)/bookings")} style={[styles.serviceCard, wide && styles.serviceCardWide]}>
                <View style={[styles.serviceIcon, styles.amberIcon]}><AppIcon name="bookings" color={colors.primary} size={20} /></View>
                <Text style={styles.serviceTitle}>My Journey</Text>
                <Text style={styles.serviceDescription}>Review requests and appointments</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Open Medical Locker" onPress={() => router.push("/(tabs)/medical-locker")} style={[styles.serviceCard, wide && styles.serviceCardWide]}>
                <View style={[styles.serviceIcon, styles.blueIcon]}><AppIcon name="records" color={colors.primary} size={20} /></View>
                <Text style={styles.serviceTitle}>Medical Locker</Text>
                <Text style={styles.serviceDescription}>View available document tools</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Open general symptom information" onPress={() => router.push("/symptom-urgency-guidance")} style={[styles.serviceCard, wide && styles.serviceCardWide]}>
                <View style={[styles.serviceIcon, styles.amberIcon]}><AppIcon name="symptoms" color={colors.primary} size={20} /></View>
                <Text style={styles.serviceTitle}>Symptom guidance</Text>
                <Text style={styles.serviceDescription}>General information, not a diagnosis</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Upcoming appointment</Text></View>
          {loading ? <Text style={styles.sectionNote}>Loading appointment details…</Text> : null}
          {!loading && appointmentError ? (
            <>
              <Text accessibilityRole="alert" style={styles.error}>{appointmentError}</Text>
              <Pressable accessibilityRole="button" onPress={() => void loadDashboard()} style={styles.retry}><Text style={styles.retryText}>Retry</Text></Pressable>
            </>
          ) : null}
          {!loading && !appointmentError && !appointment ? (
            <>
              <Text style={styles.sectionNote}>{guest ? "You are browsing as a guest. Sign in to see account bookings." : "No confirmed upcoming appointments were returned for your account."}</Text>
              {!guest ? <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/find-care")} style={styles.retry}><Text style={styles.retryText}>Find care</Text></Pressable> : null}
            </>
          ) : null}
          {!loading && appointment ? (
            <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/bookings")} style={styles.appointment}>
              <Text style={styles.appointmentName}>{appointment.doctorName}</Text>
              <Text style={styles.appointmentMeta}>{appointment.hospital.name} · {appointment.hospital.city}</Text>
              <Text style={styles.appointmentMeta}>{appointment.date} at {appointment.startTime}</Text>
            </Pressable>
          ) : null}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
