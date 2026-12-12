import { useCallback, useState } from "react";
import { Alert, Linking, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { Profile } from "@vitalsgo/contracts";
import { emergencyContactAction, emergencyNumberStatus, locationPermissionStatus } from "./sos-emergency.logic";
import { emergencyProfileError, loadEmergencyProfile } from "./sos-emergency.service";
import { styles } from "./sos-emergency.styles";

export function SosEmergencyScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setProfile(null);
    loadEmergencyProfile(controller.signal)
      .then(setProfile)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(emergencyProfileError(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  const contact = profile ? { name: profile.profile?.emergencyContactName ?? null, phone: profile.profile?.emergencyContactPhone ?? null } : null;
  const callAction = contact ? emergencyContactAction(contact) : null;
  const callContact = async () => {
    if (!callAction) return;
    try {
      if (await Linking.canOpenURL(callAction.url)) await Linking.openURL(callAction.url);
      else Alert.alert("Calling unavailable", "This device cannot start a phone call. Use another phone to contact your saved emergency contact.");
    } catch {
      Alert.alert("Calling unavailable", "This device could not start a phone call. Use another phone to contact your saved emergency contact.");
    }
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>SOS / emergency</Text>
    <Text style={styles.intro}>Quick access to your saved emergency contact and practical next steps.</Text>
    <View style={styles.emergency}>
      <Text style={styles.emergencyTitle}>If you need emergency help now</Text>
      <Text style={styles.emergencyCopy}>Contact local emergency services using a number verified for your current location, or go to the nearest emergency department. VitalsGo cannot dispatch an ambulance or emergency assistance.</Text>
      <Text style={styles.note}>{emergencyNumberStatus}</Text>
    </View>

    <Text accessibilityRole="header" style={styles.section}>Your emergency contact</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading your saved contact…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {profile ? <View style={styles.card}>
      <Text style={styles.label}>Name</Text><Text style={styles.value}>{contact?.name?.trim() || "No emergency contact saved"}</Text>
      <Text style={styles.label}>Phone</Text><Text style={styles.value}>{callAction ? contact?.phone : "No usable phone number saved"}</Text>
      {callAction ? <Pressable accessibilityRole="button" accessibilityLabel={callAction.label} onPress={() => void callContact()} style={styles.action}><Text style={styles.actionText}>{callAction.label}</Text></Pressable> : <Text style={styles.note}>Add or update an emergency contact in your profile when that option is available.</Text>}
    </View> : null}

    <Text accessibilityRole="header" style={styles.section}>Location permission</Text>
    <View style={styles.card}><Text style={styles.label}>Status</Text><Text style={styles.value}>{locationPermissionStatus}</Text><Text style={styles.note}>This app has no location permission flow configured. Your location is not collected or shared from this screen; tell emergency services your location directly.</Text></View>

    <Text accessibilityRole="header" style={styles.section}>If calling is unavailable</Text>
    <View style={styles.card}><Text style={styles.value}>Ask someone nearby to call local emergency services, go to the nearest emergency department, or use another phone to contact your saved person. Do not wait for a response from VitalsGo.</Text></View>
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
