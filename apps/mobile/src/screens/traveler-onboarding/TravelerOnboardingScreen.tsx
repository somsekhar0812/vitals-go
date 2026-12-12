import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { isLanguageCode, languages, readLanguagePreference, type LanguageCode } from "@/screens/language-selection/language-preference";
import { colors } from "@/theme/colors";
import { loadTravelerProfile, saveTravelerProfile } from "./onboarding-service";
import { styles } from "./traveler-onboarding.styles";

const nameIsValid = (name: string) => name.trim().length >= 2 && name.trim().length <= 120;

export function TravelerOnboardingScreen() {
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [email, setEmail] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const [profile, savedLanguage] = await Promise.all([
        loadTravelerProfile(),
        readLanguagePreference().catch(() => null)
      ]);
      setName(profile.profile?.fullName ?? "");
      setEmail(profile.email);
      setPhone(profile.phone);
      const profileLanguage = profile.profile?.language ?? null;
      setLanguage(isLanguageCode(profileLanguage) ? profileLanguage : savedLanguage ?? "en");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your profile. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadProfile(); }, []);

  const save = async () => {
    if (!nameIsValid(name)) {
      setError("Enter a name between 2 and 120 characters.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveTravelerProfile({ fullName: name.trim(), language });
      router.replace("/(tabs)/home");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your profile could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.link}>‹  Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>Your traveler profile</Text>
        <Text style={styles.intro}>Add the basics to personalize your care journey. You can update them later.</Text>

        <Text nativeID="name-label" style={styles.fieldLabel}>Full name</Text>
        <TextInput
          accessibilityLabel="Full name, required"
          accessibilityHint="Used to identify your traveler profile"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={120}
          onChangeText={setName}
          placeholder="Enter your name"
          placeholderTextColor={colors.muted}
          returnKeyType="done"
          style={styles.input}
          value={name}
        />
        <Text style={styles.help}>Your name identifies your profile and helps care providers address you correctly.</Text>

        <Text style={styles.sectionLabel}>Preferred language</Text>
        <View accessibilityRole="radiogroup" style={styles.languageList}>
          {languages.map(({ code, name: label, nativeName }) => {
            const selected = language === code;
            return (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityLabel={`${label}, ${nativeName}`}
                accessibilityState={{ checked: selected }}
                onPress={() => setLanguage(code)}
                style={[styles.languageOption, selected && styles.languageSelected]}
              >
                <Text style={styles.languageText}>{label}</Text>
                <Text style={styles.languageNative}>{nativeName}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Account contact details</Text>
          <Text style={styles.contact}>Email: {email || "Not provided"}</Text>
          <Text style={styles.contact}>Phone: {phone || "Not provided"}</Text>
          <Text style={styles.help}>Contact details come from your account and are not changed here.</Text>
        </View>
        <Text style={styles.notice}>Date of birth is not requested because it is not needed to create this basic profile.</Text>

        <View style={styles.footer}>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={loading ? "Retry loading profile" : "Save traveler profile"}
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={loading ? () => void loadProfile() : () => void save()}
            style={[styles.button, saving && styles.disabled]}
          >
            <Text style={styles.buttonText}>{loading ? "Retry" : saving ? "Saving…" : "Save and continue"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

