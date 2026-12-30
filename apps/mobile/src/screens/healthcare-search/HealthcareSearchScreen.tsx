import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { getRecentSearches, getSpecialtySuggestions, rememberSearch, type SpecialtySuggestion } from "./search-service";
import { sanitizeSearchQuery } from "./search-query";
import { styles } from "./healthcare-search.styles";

export function HealthcareSearchScreen() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SpecialtySuggestion[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [suggestionRetry, setSuggestionRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getRecentSearches().then((items) => { if (active) setRecent(items); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const cleanQuery = sanitizeSearchQuery(query);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      getSpecialtySuggestions(cleanQuery, controller.signal)
        .then((items) => setSuggestions(items))
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Suggestions could not be loaded.");
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, suggestionRetry]);

  const search = async (value = query, kind: "all" | "facilities" | "doctors" = "all") => {
    const cleanQuery = sanitizeSearchQuery(value);
    if (cleanQuery.length < 2) {
      setQueryError("Enter at least 2 characters to search.");
      return;
    }
    setQueryError(null);
    setQuery(cleanQuery);
    await rememberSearch(cleanQuery).catch(() => undefined);
    setRecent(await getRecentSearches().catch(() => recent));
    router.push({ pathname: "/search-results", params: { q: cleanQuery, kind } });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>Find healthcare</Text>
        <Text style={styles.intro}>Search facilities, doctors, specialties, and services by name or city.</Text>
        <View style={styles.searchRow}>
          <TextInput
            accessibilityLabel="Search healthcare"
            autoCorrect={false}
            maxLength={120}
            onChangeText={(value) => { setQuery(value); setQueryError(null); }}
            onSubmitEditing={() => void search()}
            placeholder="Hospital, doctor, specialty, or service"
            placeholderTextColor="#52616B"
            returnKeyType="search"
            style={styles.input}
            value={query}
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery("")} style={styles.clear}>
              <Text style={styles.clearText}>×</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Show search results" onPress={() => void search()} style={styles.submit}>
            <Text style={styles.submitText}>Search</Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>Search results use VitalsGo listings. Service matches are shown with their facility.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push("/map-view")} style={[styles.chip, { alignSelf: "flex-start", marginTop: 12 }]}><Text style={styles.chipText}>Hospitals near me on a map</Text></Pressable>
        {queryError ? <Text accessibilityRole="alert" style={styles.error}>{queryError}</Text> : null}

        {recent.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent searches</Text>
            <View style={styles.chipList}>
              {recent.map((item) => (
                <Pressable key={item} accessibilityRole="button" accessibilityLabel={`Search again: ${item}`} onPress={() => void search(item)} style={styles.chip}>
                  <Text style={styles.chipText}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{query.trim() ? "Specialty suggestions" : "Browse specialties"}</Text>
          {sanitizeSearchQuery(query).length >= 2 ? (
            <View style={[styles.chipList, { marginBottom: 10 }]}>
              <Pressable accessibilityRole="button" onPress={() => void search(query, "facilities")} style={styles.chip}><Text style={styles.chipText}>Facilities matching “{sanitizeSearchQuery(query)}”</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => void search(query, "doctors")} style={styles.chip}><Text style={styles.chipText}>Doctors matching “{sanitizeSearchQuery(query)}”</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => void search(query, "facilities")} style={styles.chip}><Text style={styles.chipText}>Services matching “{sanitizeSearchQuery(query)}”</Text></Pressable>
            </View>
          ) : null}
          {loading ? <Text style={styles.loading}>Loading suggestions…</Text> : null}
          {error ? (
            <>
              <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
              <Pressable accessibilityRole="button" onPress={() => setSuggestionRetry((value) => value + 1)} style={styles.retry}><Text style={styles.retryText}>Retry suggestions</Text></Pressable>
            </>
          ) : null}
          {!loading && !error && suggestions.length === 0 ? <Text style={styles.hint}>No specialty suggestions. Try a different search.</Text> : null}
          <View style={styles.chipList}>
            {suggestions.map(({ id, name }) => (
              <Pressable key={id} accessibilityRole="button" accessibilityLabel={`View ${name} specialty details`} onPress={() => router.push({ pathname: "/specialty-service-detail", params: { specialtyId: id, specialtyName: name } })} style={styles.chip}>
                <Text style={styles.chipText}>{name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
