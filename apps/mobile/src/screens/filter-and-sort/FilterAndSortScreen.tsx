import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { getSpecialtySuggestions, type SpecialtySuggestion } from "@/screens/healthcare-search/search-service";
import { filterRouteParams, parseFilterValue } from "./filter-options";
import { styles } from "./filter-and-sort.styles";

const unavailable = ["Facility type", "Language", "Accessibility", "Distance", "Appointment time"];

export function FilterAndSortScreen() {
  const params = useLocalSearchParams<{ q?: string | string[]; kind?: string | string[]; specialtyId?: string | string[]; specialtyName?: string | string[] }>();
  const query = parseFilterValue(params.q);
  const kind = parseFilterValue(params.kind) || "all";
  const [selected, setSelected] = useState(() => ({ specialtyId: parseFilterValue(params.specialtyId), specialtyName: parseFilterValue(params.specialtyName) }));
  const [specialties, setSpecialties] = useState<SpecialtySuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getSpecialtySuggestions("", controller.signal, 100)
      .then(setSpecialties)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Specialties could not be loaded.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  const apply = () => router.replace(filterRouteParams(query, kind, selected));
  const reset = () => setSelected({ specialtyId: "", specialtyName: "" });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.sheet}>
        <View style={styles.handle} accessibilityElementsHidden />
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close filters" onPress={() => router.back()} style={styles.headerAction}><Text style={styles.link}>Close</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Filters and sort</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Reset filters" onPress={reset} style={styles.headerAction}><Text style={styles.link}>Reset</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.intro}>Only filters supported by VitalsGo search can be applied.</Text>
          {unavailable.map((label) => (
            <View key={label} accessibilityRole="text" style={styles.unavailable}>
              <Text style={styles.label}>{label}</Text><Text style={styles.status}>Unavailable · not provided by search</Text>
            </View>
          ))}

          <Text accessibilityRole="header" style={styles.section}>Specialty</Text>
          <Pressable accessibilityRole="radio" accessibilityState={{ selected: !selected.specialtyId }} onPress={() => setSelected({ specialtyId: "", specialtyName: "" })} style={styles.option}>
            <Text style={styles.optionText}>Any specialty</Text><Text style={styles.radio}>{!selected.specialtyId ? "●" : "○"}</Text>
          </Pressable>
          {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading supported specialties…</Text> : null}
          {error ? <View><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry((value) => value + 1)} style={styles.retry}><Text style={styles.link}>Retry loading specialties</Text></Pressable></View> : null}
          {!loading && !error && specialties.length === 0 ? <Text style={styles.note}>No specialties are available from the search API.</Text> : null}
          {specialties.map((item) => (
            <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ selected: selected.specialtyId === item.id }} onPress={() => setSelected({ specialtyId: item.id, specialtyName: item.name })} style={styles.option}>
              <Text style={styles.optionText}>{item.name}</Text><Text style={styles.radio}>{selected.specialtyId === item.id ? "●" : "○"}</Text>
            </Pressable>
          ))}
          <Text accessibilityRole="header" style={styles.section}>Sort</Text>
          <View accessibilityRole="text" style={styles.option}><Text style={styles.optionText}>Name · A to Z</Text><Text style={styles.status}>API default</Text></View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable accessibilityRole="button" accessibilityLabel="Apply filters and return to results" onPress={apply} style={styles.apply}><Text style={styles.applyText}>Apply filters</Text></Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
