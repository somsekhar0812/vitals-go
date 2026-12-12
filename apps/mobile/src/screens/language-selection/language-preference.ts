import AsyncStorage from "@react-native-async-storage/async-storage";

export const languagePreferenceKey = "vitalsgo.language";

export const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം" }
] as const;

export type LanguageCode = (typeof languages)[number]["code"];

export function isLanguageCode(value: string | null): value is LanguageCode {
  return languages.some(({ code }) => code === value);
}

export async function readLanguagePreference(): Promise<LanguageCode | null> {
  const value = await AsyncStorage.getItem(languagePreferenceKey);
  return isLanguageCode(value) ? value : null;
}

export function saveLanguagePreference(language: LanguageCode): Promise<void> {
  return AsyncStorage.setItem(languagePreferenceKey, language);
}
