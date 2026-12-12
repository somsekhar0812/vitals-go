import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { formatFreshness, searchHealthcare, type SearchResults } from "@/screens/healthcare-search/search-service";
import { sanitizeSearchQuery } from "@/screens/healthcare-search/search-query";
import { visibleSearchResults } from "@/screens/search-results/result-filter";
import { selectedFacility } from "./map-view-state";
import { styles } from "./map-view.styles";

export function MapViewScreen() {
  const params = useLocalSearchParams<{ q?: string | string[]; specialtyId?: string | string[]; specialtyName?: string | string[] }>();
  const query = sanitizeSearchQuery(Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "");
  const specialtyId = Array.isArray(params.specialtyId) ? params.specialtyId[0] : params.specialtyId;
  const specialtyName = Array.isArray(params.specialtyName) ? params.specialtyName[0] : params.specialtyName;
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    searchHealthcare(query, controller.signal, { specialtyId: specialtyId || undefined })
      .then(setResults)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Search is unavailable. Check your connection and retry.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, specialtyId, retryCount]);

  const facilities = useMemo(
    () => results ? visibleSearchResults(results, "facilities", specialtyName || null).hospitals : [],
    [results, specialtyName]
  );
  const selected = selectedFacility(facilities, selectedId);
  const retry = () => { setResults(null); setRetryCount((count) => count + 1); };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to search results" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Map view</Text>
        </View>
        <Text style={styles.query}>Facilities for “{query}”</Text>
        {results ? <Text style={styles.freshness}>{formatFreshness(results.fetchedAt)}</Text> : null}

        <View style={styles.unavailable}>
          <Text accessibilityRole="header" style={styles.unavailableTitle}>Map unavailable</Text>
          <Text style={styles.body}>This build has no configured map provider or API key, and facility results do not include coordinates. Pins cannot be shown.</Text>
          <Text style={styles.note}>Your device location has not been requested. You can browse the facility list without sharing it.</Text>
        </View>

        {results ? <Text style={styles.source}>{results.mode === "production" ? "VitalsGo API listings" : "DEMO LISTINGS · Not live provider availability"}</Text> : null}
        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading facility list…</Text> : null}
        {error ? <><Text accessibilityRole="alert" style={styles.error}>Search is unavailable. Check your connection and retry.</Text><Pressable accessibilityRole="button" onPress={retry} style={styles.retry}><Text style={styles.link}>Retry facility search</Text></Pressable></> : null}

        {!loading && !error && facilities.length === 0 ? <Text style={styles.empty}>No facility listings are available for this search. Return to results to review doctors or try another search.</Text> : null}
        {!loading && !error && facilities.length > 0 ? (
          <>
            <Text accessibilityRole="header" style={styles.section}>Facility list alternative</Text>
            {facilities.map((facility) => (
              <Pressable key={facility.id} accessibilityRole="button" accessibilityState={{ selected: selectedId === facility.id }} accessibilityLabel={`Preview ${facility.name}`} onPress={() => setSelectedId(facility.id)} style={[styles.facility, selectedId === facility.id && styles.facilitySelected]}>
                <Text style={styles.facilityName}>{facility.name}</Text>
                <Text style={styles.body}>{facility.address} · {facility.city}</Text>
                {facility.specialties.length > 0 ? <Text style={styles.body}>Specialties: {facility.specialties.join(", ")}</Text> : null}
                <Text style={styles.selectHint}>{selectedId === facility.id ? "Selected for preview" : "Select to preview"}</Text>
              </Pressable>
            ))}
          </>
        ) : null}

        {selected ? (
          <View accessibilityLiveRegion="polite" style={styles.preview}>
            <Text accessibilityRole="header" style={styles.section}>Selected facility</Text>
            <Text style={styles.facilityName}>{selected.name}</Text>
            <Text style={styles.body}>{selected.address} · {selected.city}</Text>
            {selected.specialties.length > 0 ? <Text style={styles.body}>Specialties: {selected.specialties.join(", ")}</Text> : null}
            <Text style={styles.note}>Location is from the facility listing. It has not been placed or verified on a map.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${selected.name}`} onPress={() => router.push({ pathname: "/hospital-clinic-details/[hospitalId]", params: { hospitalId: selected.id } })} style={styles.previewAction}>
              <Text style={styles.previewActionText}>View facility details</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
