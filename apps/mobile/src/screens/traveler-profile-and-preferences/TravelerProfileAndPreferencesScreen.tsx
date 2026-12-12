import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { Profile } from "@vitalsgo/contracts";
import { languages, type LanguageCode } from "@/screens/language-selection/language-preference";
import { profileDraft, privacyPreferenceNotice, validateProfileDraft, notificationPreferenceNotice, type TravelerProfileDraft } from "./traveler-profile.logic";
import { loadProfileSettings, profileSettingsError, saveProfileSettings } from "./traveler-profile.service";
import { styles } from "./traveler-profile-and-preferences.styles";

export function TravelerProfileAndPreferencesScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<TravelerProfileDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [retry, setRetry] = useState(0);

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError(null); setSuccess(false); setProfile(null); setDraft(null);
    try {
      const result = await loadProfileSettings(signal);
      if (!signal.aborted) { setProfile(result); setDraft(profileDraft(result)); }
    } catch (cause) {
      if (!signal.aborted) setError(profileSettingsError(cause));
    } finally { if (!signal.aborted) setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, retry]));

  const update = <K extends keyof TravelerProfileDraft>(key: K, value: TravelerProfileDraft[K]) => {
    setDraft((current) => current ? { ...current, [key]: value } : current);
    setError(null); setSuccess(false);
  };

  const save = async () => {
    if (!draft) return;
    const validationError = validateProfileDraft(draft);
    if (validationError) { setError(validationError); setSuccess(false); return; }
    setSaving(true); setError(null); setSuccess(false);
    try {
      const result = await saveProfileSettings({
        fullName: draft.fullName.trim(),
        language: draft.language,
        emergencyContactName: draft.emergencyContactName.trim() || null,
        emergencyContactPhone: draft.emergencyContactPhone.trim() || null,
        accessibilityPreferences: draft.accessibility
      });
      setProfile(result); setDraft(profileDraft(result)); setSuccess(true);
    } catch (cause) { setError(profileSettingsError(cause, true)); }
    finally { setSaving(false); }
  };

  const field = (label: string, value: string, onChangeText: (value: string) => void, options: { maxLength: number; keyboardType?: "default" | "phone-pad"; helper?: string }) => <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} maxLength={options.maxLength} onChangeText={onChangeText} value={value} placeholderTextColor="#52616B" keyboardType={options.keyboardType} style={styles.input} />
    {options.helper ? <Text style={styles.note}>{options.helper}</Text> : null}
  </View>;

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Profile and preferences</Text>
    <Text style={styles.intro}>Update profile details and preferences. Only supported fields are saved to your authenticated account.</Text>

    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading profile settings…</Text> : null}
    {error && !draft ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry((count) => count + 1)} style={styles.secondary}><Text style={styles.secondaryText}>Retry loading profile</Text></Pressable></> : null}
    {draft && profile ? <>
      <Text accessibilityRole="header" style={styles.section}>Personal details</Text>
      {field("Full name", draft.fullName, (value) => update("fullName", value), { maxLength: 120 })}
      <View style={styles.field}><Text style={styles.label}>Email · account-managed</Text><Text style={styles.readOnly}>{profile.email || "Not provided"}</Text></View>
      <View style={styles.field}><Text style={styles.label}>Phone · account-managed</Text><Text style={styles.readOnly}>{profile.phone || "Not provided"}</Text></View>
      {field("Emergency contact name (optional)", draft.emergencyContactName, (value) => update("emergencyContactName", value), { maxLength: 120 })}
      {field("Emergency contact phone (optional)", draft.emergencyContactPhone, (value) => update("emergencyContactPhone", value), { maxLength: 32, keyboardType: "phone-pad" })}

      <Text accessibilityRole="header" style={styles.section}>Preferred language</Text>
      <View accessibilityRole="radiogroup">{languages.map(({ code, name, nativeName }) => {
        const selected = draft.language === code;
        return <Pressable key={code} accessibilityRole="radio" accessibilityLabel={`${name}, ${nativeName}`} accessibilityState={{ checked: selected }} onPress={() => update("language", code as LanguageCode)} style={[styles.option, selected && styles.selected]}><Text style={styles.optionText}>{name} · {nativeName}</Text><Text style={styles.optionText}>{selected ? "Selected" : ""}</Text></Pressable>;
      })}</View>

      <Text accessibilityRole="header" style={styles.section}>Accessibility preferences</Text>
      <Text style={styles.note}>Saved to your profile. Some app areas may not yet apply every preference.</Text>
      <View style={styles.card}>{([
        ["largeText", "Larger text", "Request larger text where supported."],
        ["highContrast", "Higher contrast", "Request stronger contrast where supported."],
        ["screenReaderSupport", "Screen reader support", "Record your preference for accessible interactions."]
      ] as const).map(([key, title, hint]) => <View key={key} style={styles.toggleRow}><View style={styles.toggleCopy}><Text style={styles.toggleTitle}>{title}</Text><Text style={styles.toggleHint}>{hint}</Text></View><Switch accessibilityLabel={title} value={draft.accessibility[key]} onValueChange={(value) => update("accessibility", { ...draft.accessibility, [key]: value })} /></View>)}</View>

      <Text accessibilityRole="header" style={styles.section}>Notification settings</Text>
      <Text style={styles.notice}>{notificationPreferenceNotice}</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push("/notification-preferences")} style={styles.secondary}><Text style={styles.secondaryText}>Manage device permission</Text></Pressable>

      <Text accessibilityRole="header" style={styles.section}>Privacy</Text>
      <Text style={styles.notice}>{privacyPreferenceNotice}</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push("/share-medical-information")} style={styles.secondary}><Text style={styles.secondaryText}>Review sharing availability</Text></Pressable>

      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {success ? <Text accessibilityLiveRegion="polite" style={styles.success}>Profile settings saved to your account.</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving || loading }} disabled={saving || loading} onPress={() => void save()} style={[styles.button, (saving || loading) && styles.buttonDisabled]}><Text style={styles.buttonText}>{saving ? "Saving…" : "Save profile settings"}</Text></Pressable>
    </> : null}
  </ScrollView></SafeAreaView>;
}
