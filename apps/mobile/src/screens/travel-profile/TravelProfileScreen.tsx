import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { loadTravelPlan, saveTravelPlan, type TravelPlan } from "./travel-profile-service";
import { validateTravelPlan } from "./travel-profile-validation";
import { styles } from "./travel-profile.styles";

const emptyPlan: TravelPlan = { currentCity: "", destination: "", departureDate: "", returnDate: "", accommodation: "" };

export function TravelProfileScreen() {
  const [plan, setPlan] = useState<TravelPlan>(emptyPlan);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accommodationOpen, setAccommodationOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    setLoadFailed(false);
    try {
      const existing = await loadTravelPlan();
      if (existing) {
        setPlan(existing);
        setAccommodationOpen(Boolean(existing.accommodation));
      }
    } catch {
      setLoadFailed(true);
      setError("Your saved travel draft could not be loaded. Retry before replacing it.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const update = (key: keyof TravelPlan, value: string) => {
    setPlan((current) => ({ ...current, [key]: value }));
    setError(null);
    setSaved(false);
  };

  const save = async () => {
    const validationError = validateTravelPlan(plan);
    if (validationError) {
      setError(validationError);
      setSaved(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveTravelPlan({ ...plan, currentCity: plan.currentCity.trim(), destination: plan.destination.trim(), accommodation: plan.accommodation.trim() });
      setSaved(true);
    } catch {
      setError("The travel draft could not be saved on this device. Retry to save it.");
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, key: keyof TravelPlan, placeholder: string, helper?: string) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="words"
        maxLength={key === "accommodation" ? 300 : 100}
        onChangeText={(value) => update(key, value)}
        placeholder={placeholder}
        placeholderTextColor="#52616B"
        returnKeyType="next"
        style={styles.input}
        value={plan[key]}
      />
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>‹  Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>Your travel plans</Text>
        <Text style={styles.intro}>Add a few details to shape your journey. You can edit or skip this step.</Text>

        {field("Current city", "currentCity", "City you are travelling from")}
        {field("Destination", "destination", "City you plan to visit")}
        <View style={styles.dateRow}>
          <View style={styles.dateField}>{field("Departure date", "departureDate", "YYYY-MM-DD", "Use year-month-day format.")}</View>
          <View style={styles.dateField}>{field("Return date", "returnDate", "YYYY-MM-DD", "Must be after departure.")}</View>
        </View>

        <View style={styles.accommodation}>
          <View style={styles.accommodationTop}>
            <Text style={styles.accommodationTitle}>Accommodation (optional)</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={accommodationOpen ? "Skip accommodation details" : plan.accommodation ? "Edit accommodation details" : "Add accommodation details"}
              onPress={() => {
                if (accommodationOpen) update("accommodation", "");
                setAccommodationOpen((open) => !open);
              }}
              style={styles.smallButton}
            >
              <Text style={styles.actionText}>{accommodationOpen ? "Skip" : plan.accommodation ? "Edit" : "Add details"}</Text>
            </Pressable>
          </View>
          {accommodationOpen
            ? <View style={{ marginTop: 12 }}>{field("Accommodation note", "accommodation", "Optional place or stay preference")}</View>
            : <Text style={styles.stateText}>{plan.accommodation ? "Details saved in this draft." : "Skipped for now."}</Text>}
        </View>

        <View style={styles.planNotice}>
          <Text style={styles.noticeText}>These are your own planning details, saved privately on this device. VitalsGo has not verified travel, availability, or accommodation, and nothing is booked. Location permission is not required; enter cities yourself.</Text>
        </View>

        <View style={styles.footer}>
          {loading ? <Text style={styles.stateText}>Loading saved draft…</Text> : null}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {saved ? <Text accessibilityRole="text" style={styles.success}>Draft saved on this device. It is not a booking.</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={loadFailed ? "Retry loading saved draft" : saving ? "Saving travel draft" : "Save travel draft"}
            accessibilityState={{ disabled: loading || saving || loadFailed }}
            disabled={loading || saving || loadFailed}
            onPress={() => void save()}
            style={[styles.save, (loading || saving || loadFailed) && styles.saveDisabled]}
          >
            <Text style={styles.saveText}>{loading ? "Loading…" : saving ? "Saving…" : "Save draft"}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/home")} style={styles.skip}>
            <Text style={styles.actionText}>Skip for now</Text>
          </Pressable>
          {loadFailed && !loading ? (
            <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.skip}>
              <Text style={styles.actionText}>Retry loading saved draft</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
