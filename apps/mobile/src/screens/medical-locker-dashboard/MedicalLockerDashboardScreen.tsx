import { useCallback, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { categoryCounts, documentCategories, hasDemoDocuments } from "./medical-locker-dashboard.logic";
import { loadMedicalLockerInventory, medicalLockerErrorMessage, type MedicalLockerInventory } from "./medical-locker-dashboard.service";
import { styles } from "./medical-locker-dashboard.styles";

function titleCase(value: string): string { return value.split(/[-_\s]+/).filter(Boolean).map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }

export function MedicalLockerDashboardScreen() {
  const [inventory, setInventory] = useState<MedicalLockerInventory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null);
    loadMedicalLockerInventory(controller.signal)
      .then(setInventory)
      .catch((cause: unknown) => { if (!controller.signal.aborted) { setInventory(null); setError(medicalLockerErrorMessage(cause)); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]));

  const counts = useMemo(() => categoryCounts(inventory?.items ?? []), [inventory]);
  const extraCategories = Object.keys(counts).filter((id) => !documentCategories.some((item) => item.id === id));
  const demo = inventory ? inventory.isDemo || hasDemoDocuments(inventory.items, inventory.source === "demo" ? inventory.source : undefined) : false;

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Medical Locker</Text>
    <Text style={styles.intro}>A private place for your medical document records.</Text>

    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking secure document storage…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setReload((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}

    {inventory?.available ? <>
      <View style={styles.countCard}><Text style={styles.countLabel}>Documents in your locker</Text><Text accessibilityLiveRegion="polite" style={styles.count}>{inventory.total}</Text></View>
      {demo ? <Text style={styles.demo}>DEMO METADATA · not live medical records</Text> : null}
      <Text accessibilityRole="header" style={styles.section}>Document categories</Text>
      {documentCategories.map((category) => <View key={category.id} style={styles.category}><Text style={styles.categoryLabel}>{category.label}</Text><Text style={styles.categoryCount}>{counts[category.id] ?? 0}</Text></View>)}
      {extraCategories.map((category) => <View key={category} style={styles.category}><Text style={styles.categoryLabel}>{titleCase(category)}</Text><Text style={styles.categoryCount}>{counts[category] ?? 0}</Text></View>)}
      {inventory.total === 0 ? <View style={styles.empty}><Text accessibilityRole="header" style={styles.emptyTitle}>No documents yet</Text><Text style={styles.note}>Documents you add will appear here. Only metadata counts are shown on this dashboard.</Text></View> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="View medical document upload options" onPress={() => router.push("/medical-document-upload")} style={styles.action}><Text style={styles.actionText}>Upload a document</Text></Pressable>
      <Text style={styles.note}>Document upload is not available in this build. Document names and private contents are not displayed here.</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push("/share-medical-information")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Share medical information</Text></Pressable>
    </> : inventory && !inventory.available ? <>
      <View style={styles.countCard}><Text style={styles.countLabel}>Document count</Text><Text style={styles.count}>Unavailable</Text></View>
      <Text accessibilityRole="header" style={styles.section}>Document categories</Text>
      {documentCategories.map((category) => <View key={category.id} style={styles.category}><Text style={styles.categoryLabel}>{category.label}</Text><Text style={styles.categoryCount}>—</Text></View>)}
      <View style={styles.empty}><Text accessibilityRole="header" style={styles.emptyTitle}>Secure storage is not enabled</Text><Text style={styles.note}>The service configuration reports medical document storage as unavailable. No metadata was requested, and no records are assumed to be absent.</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="View why medical document upload is unavailable" onPress={() => router.push("/medical-document-upload")} style={styles.action}><Text style={styles.actionText}>Upload unavailable</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.push("/share-medical-information")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Sharing unavailable</Text></Pressable>
    </> : null}
    {inventory ? <Text style={styles.note}>Source: {inventory.source}. Document metadata is accessed through the authenticated API; this screen does not store records locally.</Text> : null}
  </ScrollView></SafeAreaView>;
}
