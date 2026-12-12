import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { styles } from "./language-selection.styles";
import { isLanguageCode, languages, readLanguagePreference, saveLanguagePreference, type LanguageCode } from "./language-preference";

export function LanguageSelectionScreen() {
  const [selected, setSelected] = useState<LanguageCode>("en");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    readLanguagePreference()
      .then((language) => { if (active && language) setSelected(language); })
      .catch(() => { if (active) setError("Could not load your saved language. Choose one and try again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const continueWithLanguage = async () => {
    if (!isLanguageCode(selected)) return;
    setSaving(true);
    setError(null);
    try {
      await saveLanguagePreference(selected);
      router.replace("/welcome");
    } catch {
      setError("Your choice could not be saved. Check your device storage and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹  Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.heading}>Choose your language</Text>
        <Text style={styles.subheading}>Select the language you prefer to use in VitalsGo.</Text>

        <View accessibilityRole="radiogroup" style={styles.list}>
          {languages.map(({ code, name, nativeName }) => {
            const chosen = selected === code;
            return (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityState={{ checked: chosen }}
                accessibilityLabel={`${name}, ${nativeName}`}
                onPress={() => setSelected(code)}
                style={[styles.option, chosen && styles.optionSelected]}
              >
                <View style={styles.languageNames}>
                  <Text style={styles.languageName}>{name}</Text>
                  <Text style={styles.nativeName}>{nativeName}</Text>
                </View>
                <View style={[styles.indicator, chosen && styles.indicatorSelected]}>
                  {chosen ? <View style={styles.indicatorDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.note}>Your preference is saved on this device. Some screens may not yet be available in every language.</Text>
        <View style={styles.footer}>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue with selected language"
            accessibilityState={{ disabled: loading || saving }}
            disabled={loading || saving}
            onPress={continueWithLanguage}
            style={[styles.continueButton, (loading || saving) && styles.continueDisabled]}
          >
            <Text style={styles.continueLabel}>{loading ? "Loading…" : saving ? "Saving…" : "Continue"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
