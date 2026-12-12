import { useCallback, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Switch, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { Profile } from "@vitalsgo/contracts";
import { buildEmergencyCardPreview, hasCardContent, privacyDisclosure, type CardFields } from "./emergency-information-card.logic";
import { emergencyCardProfileError, loadEmergencyCardProfile } from "./emergency-information-card.service";
import { styles } from "./emergency-information-card.styles";

export function EmergencyInformationCardScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fields, setFields] = useState<CardFields>({ name: false, emergencyContact: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setProfile(null);
    loadEmergencyCardProfile(controller.signal)
      .then(setProfile)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(emergencyCardProfileError(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  const preview = useMemo(() => profile ? buildEmergencyCardPreview(profile, fields) : null, [profile, fields]);
  const updateField = (key: keyof CardFields, value: boolean) => setFields((current) => ({ ...current, [key]: value }));

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Emergency information card</Text>
    <Text style={styles.intro}>Choose a small set of details for a private on-screen preview. Medical records are never included.</Text>
    <Text style={styles.disclosure}>{privacyDisclosure}</Text>

    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading your profile…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {profile ? <>
      <Text accessibilityRole="header" style={styles.section}>Choose what to include</Text>
      <Text style={styles.helper}>Nothing is selected by default. Select only information you want visible in the preview.</Text>
      <View style={styles.card}>
        <View style={styles.row}><View style={styles.rowCopy}><Text style={styles.label}>Your name</Text><Text style={styles.value}>{profile.profile?.fullName?.trim() || "Not provided in profile"}</Text></View><Switch accessibilityLabel="Include your name" disabled={!profile.profile?.fullName?.trim()} value={fields.name} onValueChange={(value) => updateField("name", value)} /></View>
        <View style={styles.row}><View style={styles.rowCopy}><Text style={styles.label}>Emergency contact</Text><Text style={styles.value}>{profile.profile?.emergencyContactName?.trim() || "No contact name saved"}{profile.profile?.emergencyContactPhone?.trim() ? ` · ${profile.profile.emergencyContactPhone.trim()}` : ""}</Text></View><Switch accessibilityLabel="Include emergency contact" disabled={!profile.profile?.emergencyContactName?.trim() && !profile.profile?.emergencyContactPhone?.trim()} value={fields.emergencyContact} onValueChange={(value) => updateField("emergencyContact", value)} /></View>
      </View>

      <Text accessibilityRole="header" style={styles.section}>Who can see this?</Text>
      <View style={styles.card}>
        <View accessibilityRole="radio" accessibilityState={{ checked: true }} style={styles.privacyOption}><View style={styles.radio}><View style={styles.radioSelected} /></View><Text style={styles.label}>Only me · private preview</Text></View>
        <View accessibilityState={{ disabled: true }} style={[styles.privacyOption, styles.disabled]}><View style={styles.radio} /><View style={styles.rowCopy}><Text style={styles.label}>Share with a care provider or contact</Text><Text style={styles.value}>Unavailable · secure sharing and recipient controls are not configured.</Text></View></View>
      </View>

      <Text accessibilityRole="header" style={styles.section}>Preview</Text>
      <View accessibilityLiveRegion="polite" style={styles.preview}>
        <Text style={styles.previewLabel}>Private · not stored or shared</Text>
        {!preview || !hasCardContent(preview) ? <Text style={styles.note}>No details selected.</Text> : <>
          {preview.name ? <Text style={styles.previewValue}>Name · {preview.name}</Text> : null}
          {preview.contactName ? <Text style={styles.previewValue}>Emergency contact · {preview.contactName}</Text> : null}
          {preview.contactPhone ? <Text style={styles.previewValue}>Contact phone · {preview.contactPhone}</Text> : null}
        </>}
      </View>
      <Text style={styles.note}>This preview is held in screen memory only and will be cleared when you leave. It does not create a credential or give anyone access.</Text>
    </> : null}

    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to Profile</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
