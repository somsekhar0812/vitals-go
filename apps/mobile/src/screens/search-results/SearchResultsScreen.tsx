import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { formatFreshness, searchHealthcare, type SearchResults } from "@/screens/healthcare-search/search-service";
import { sanitizeSearchQuery } from "@/screens/healthcare-search/search-query";
import { parseResultKind, resultKinds, visibleSearchResults } from "./result-filter";
import { styles } from "./search-results.styles";

export function SearchResultsScreen() {
  const params = useLocalSearchParams<{ q?: string | string[]; kind?: string | string[]; specialtyId?: string | string[]; specialtyName?: string | string[] }>();
  const query = sanitizeSearchQuery(Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "");
  const specialtyId = Array.isArray(params.specialtyId) ? params.specialtyId[0] : params.specialtyId;
  const specialtyName = Array.isArray(params.specialtyName) ? params.specialtyName[0] : params.specialtyName;
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState(() => parseResultKind(params.kind));
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    searchHealthcare(query, controller.signal, { specialtyId: specialtyId || undefined })
      .then(setResults)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Search failed. Try again.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, specialtyId, retryCount]);

  const shown = useMemo(() => results ? visibleSearchResults(results, kind, specialtyName || null) : { hospitals: [], doctors: [] }, [results, kind, specialtyName]);
  const retry = () => { setResults(null); setRetryCount((count) => count + 1); };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to healthcare search" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Search results</Text>
        </View>
        <Text style={styles.query}>For “{query}”</Text>
        {results ? (
          <Text style={styles.mode}>
            {results.mode === "production" ? "VitalsGo API listings" : results.mode === "demo" ? "DEMO DATA · Not live provider availability" : "DEMO DATA · Source mode could not be confirmed"}
          </Text>
        ) : null}
        {results ? <Text style={styles.freshness}>{formatFreshness(results.fetchedAt)}</Text> : null}

        <View style={styles.controls}>
          <View style={styles.toggles}>
            {resultKinds.map(({ value, label }) => (
              <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: kind === value }} onPress={() => setKind(value)} style={[styles.toggle, kind === value && styles.toggleActive]}>
                <Text style={styles.toggleText}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open map view" onPress={() => router.push({ pathname: "/map-view", params: { q: query, specialtyId: specialtyId ?? "", specialtyName: specialtyName ?? "" } })} style={styles.mapToggle}>
            <Text style={styles.toggleText}>Map</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open filters and sorting"
          onPress={() => router.push({ pathname: "/filter-and-sort", params: { q: query, kind, specialtyId: specialtyId ?? "", specialtyName: specialtyName ?? "" } })}
          style={styles.mapToggle}
        >
          <Text style={styles.toggleText}>{specialtyName ? `Filters · ${specialtyName}` : "Filters and sort"}</Text>
        </Pressable>

        {specialtyName ? <Text style={styles.info}>Specialty filter: {specialtyName}</Text> : null}

        {loading ? <Text style={styles.info}>Searching VitalsGo listings…</Text> : null}
        {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={retry} style={styles.retry}><Text style={styles.retryText}>Retry search</Text></Pressable></> : null}

        {!loading && !error && shown.hospitals.length === 0 && shown.doctors.length === 0 ? (
          <Text style={styles.empty}>No matching listings. Try another name, city, specialty, or service.</Text>
        ) : null}

        {!loading && !error && shown.hospitals.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Facilities ({shown.hospitals.length})</Text>
            {shown.hospitals.map((hospital) => (
              <Pressable key={hospital.id} accessibilityRole="button" accessibilityLabel={`View details for ${hospital.name}`} onPress={() => router.push({ pathname: "/hospital-clinic-details/[hospitalId]", params: { hospitalId: hospital.id } })} style={styles.card}>
                <Text style={styles.name}>{hospital.name}</Text>
                <Text style={styles.metadata}>{hospital.address} · {hospital.city}</Text>
                {hospital.specialties.length ? <Text style={styles.metadata}>Specialties: {hospital.specialties.join(", ")}</Text> : null}
                <Text style={styles.tag}>{results?.mode === "production" ? "VitalsGo API listing" : "DEMO LISTING"}</Text>
                <Text style={styles.specialtyText}>View facility details</Text>
              </Pressable>
            ))}
          </>
        ) : null}

        {!loading && !error && shown.doctors.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Doctors ({shown.doctors.length})</Text>
            {shown.doctors.map((doctor) => (
              <Pressable key={doctor.id} accessibilityRole="button" accessibilityLabel={`View profile for ${doctor.name}`} onPress={() => router.push({ pathname: "/doctor-profile/[doctorId]", params: { doctorId: doctor.id } })} style={styles.card}>
                <Text style={styles.name}>{doctor.name}</Text>
                <Text style={styles.metadata}>{doctor.specialty?.name ?? "Specialty not listed"}</Text>
                <Text style={styles.metadata}>{doctor.hospital.name} · {doctor.hospital.city}</Text>
                <Text style={styles.tag}>{results?.mode === "production" ? "VitalsGo API listing" : "DEMO LISTING"}</Text>
                <Text style={styles.specialtyText}>View doctor profile</Text>
              </Pressable>
            ))}
          </>
        ) : null}
        <Text style={styles.info}>Distance and current appointment availability are not provided by this search API.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
