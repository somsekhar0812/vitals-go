import { useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { MAX_SYMPTOM_LENGTH, validateIntake, type UrgencyLevel } from "./symptom-guidance.logic";
import { styles } from "./symptom-urgency-guidance.styles";

const urgencyChoices: { value: UrgencyLevel; label: string }[] = [
  { value: "routine", label: "Routine · I can wait for a regular appointment" },
  { value: "soon", label: "Soon · I would like care promptly" },
  { value: "urgent", label: "Urgent · I need help now" }
];

export function SymptomUrgencyGuidanceScreen() {
  const [symptoms, setSymptoms] = useState("");
  const [urgency, setUrgency] = useState<UrgencyLevel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showGuidance, setShowGuidance] = useState(false);

  const submit = () => {
    const validationError = validateIntake(symptoms, urgency);
    setError(validationError);
    if (!validationError) setShowGuidance(true);
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Symptom and urgency guidance</Text>
    <Text style={styles.intro}>Share a brief summary and choose how soon you feel you need care. This tool cannot assess or diagnose your symptoms.</Text>
    <Text style={styles.disclosure}>Clinician-reviewed guidance is not available in this prototype. Your answers stay on this screen and are not sent or saved. For personal advice, contact a qualified health professional.</Text>

    <Text accessibilityRole="header" style={styles.label}>What would you like help with?</Text>
    <Text style={styles.helper}>Optional brief summary · avoid names and identifying details.</Text>
    <TextInput accessibilityLabel="Brief symptom summary" maxLength={MAX_SYMPTOM_LENGTH} multiline onChangeText={(value) => { setSymptoms(value); setShowGuidance(false); }} placeholder="Describe what you are experiencing" placeholderTextColor="#52616B" style={styles.input} value={symptoms} />
    <Text style={styles.counter}>{symptoms.length}/{MAX_SYMPTOM_LENGTH}</Text>

    <Text accessibilityRole="header" style={styles.label}>How soon do you feel you need care?</Text>
    <Text style={styles.helper}>This is your preference, not a medical assessment.</Text>
    <View style={styles.choices}>{urgencyChoices.map((choice) => <Pressable key={choice.value} accessibilityRole="radio" accessibilityState={{ checked: urgency === choice.value }} onPress={() => { setUrgency(choice.value); setShowGuidance(false); }} style={[styles.choice, urgency === choice.value && styles.choiceSelected]}><Text style={styles.choiceText}>{choice.label}</Text></Pressable>)}</View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Pressable accessibilityRole="button" onPress={submit} style={styles.action}><Text style={styles.actionText}>Continue</Text></Pressable>

    {showGuidance ? <View accessibilityLiveRegion="polite" style={styles.guidance}>
      <Text accessibilityRole="header" style={styles.guidanceTitle}>Informational placeholder</Text>
      <Text style={styles.guidanceCopy}>No clinician-reviewed guidance service is configured, so we can’t interpret your answers. Please contact a qualified health professional for guidance.</Text>
      <Text style={styles.guidanceCopy}>If you may be in immediate danger or have a life-threatening emergency, contact local emergency services now or go to the nearest emergency department. VitalsGo cannot dispatch emergency help.</Text>
      <Pressable accessibilityRole="button" onPress={() => setShowGuidance(false)} style={styles.reset}><Text style={styles.resetText}>Edit answers</Text></Pressable>
    </View> : null}
  </ScrollView></SafeAreaView>;
}
