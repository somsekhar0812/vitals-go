import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import type { Profile } from "@vitalsgo/contracts";
import { dateLabel, type DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";
import { getDoctorProfile, type DoctorProfile } from "@/screens/doctor-profile/doctor-profile.service";
import { getDoctorSchedule } from "@/screens/appointment-date-time/appointment-date-time.service";
import { validateVisitReason } from "./booking-patient-details.logic";
import { bookingErrorMessage, loadBookingProfile } from "./booking-patient-details.service";
import { readVisitReasonDraft, saveVisitReasonDraft } from "./booking-review-draft";
import { styles } from "./booking-patient-details.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function BookingPatientDetailsScreen() {
  const params = useLocalSearchParams<{ doctorId?: string | string[]; slotId?: string | string[]; date?: string | string[] }>();
  const doctorId = param(params.doctorId);
  const slotId = param(params.slotId);
  const date = param(params.date);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [slot, setSlot] = useState<DoctorSlot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryLoad, setRetryLoad] = useState(0);
  const [reason, setReason] = useState(() => readVisitReasonDraft() ?? "");
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([
      loadBookingProfile(),
      getDoctorProfile(doctorId, controller.signal),
      getDoctorSchedule(doctorId, date, controller.signal)
    ]).then(([account, provider, schedule]) => {
      if (controller.signal.aborted) return;
      setProfile(account);
      setDoctor(provider);
      setSlot(schedule.items.find((item) => item.id === slotId && item.available) ?? null);
      if (!schedule.items.some((item) => item.id === slotId && item.available)) setLoadError("The selected time is no longer listed. Return to the schedule and choose another time.");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setLoadError(bookingErrorMessage(error));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [doctorId, slotId, date, retryLoad]);

  const continueToReview = () => {
    const validationError = validateVisitReason(reason);
    if (validationError) { setFieldError(validationError); return; }
    if (!profile?.profile?.fullName?.trim() || !slot) return;
    saveVisitReasonDraft(reason);
    router.push({ pathname: "/review-and-confirm-booking", params: { doctorId, slotId, date } });
  };

  const validationError = validateVisitReason(reason);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to appointment date and time" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Patient and visit details</Text>
        </View>
        <Text style={styles.intro}>Review the traveler account and provide a brief reason for the appointment request.</Text>

        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading your account and selected appointment…</Text> : null}
        {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={() => setRetryLoad((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry</Text></Pressable></> : null}
        {doctor && slot ? <View style={styles.summary}><Text style={styles.summaryTitle}>{doctor.name}</Text><Text style={styles.summaryText}>{doctor.hospital.name}, {doctor.hospital.city}</Text><Text style={styles.summaryText}>{dateLabel(date)} · {slot.startTime}–{slot.endTime} · {slot.timezone}</Text><Text style={styles.summaryText}>Scheduling listing only · not provider-confirmed</Text></View> : null}

        {profile?.profile?.fullName ? <>
          <Text accessibilityRole="header" style={styles.section}>Patient</Text>
          <Text style={styles.fieldLabel}>Name on traveler account</Text>
          <Text style={styles.value}>{profile.profile.fullName}</Text>
          <Text style={styles.fieldLabel}>Account contact</Text>
          <Text style={styles.value}>{profile.email ?? profile.phone ?? "No account contact is provided"}</Text>
          {profile.email && profile.phone ? <Text style={styles.help}>Phone: {profile.phone}</Text> : null}
        </> : null}
        {profile && !profile.profile?.fullName?.trim() ? <><Text accessibilityRole="alert" style={styles.error}>Add your name to your traveler profile before sending an appointment request.</Text><Pressable accessibilityRole="button" onPress={() => router.push("/profile-setup")} style={styles.retry}><Text style={styles.link}>Complete traveler profile</Text></Pressable></> : null}

        <Text accessibilityRole="header" style={styles.section}>Visit details</Text>
        <Text nativeID="reason-label" style={styles.fieldLabel}>Brief reason for appointment <Text>(required)</Text></Text>
        <TextInput
          accessibilityLabel="Brief reason for appointment, required"
          accessibilityHint="Share only what is needed for this appointment request. Maximum 500 characters."
          accessibilityState={{ disabled: loading }}
          editable={!loading}
          maxLength={500}
          multiline
          onChangeText={(value) => { setReason(value); setFieldError(null); }}
          placeholder="For example, consultation about a health concern"
          placeholderTextColor="#52616B"
          style={styles.input}
          value={reason}
        />
        <Text style={styles.help}>{reason.trim().length}/500 characters. Do not include full medical records or details that are not needed for this request.</Text>
        {fieldError || (reason.length > 0 && validationError) ? <Text accessibilityRole="alert" style={styles.error}>{fieldError ?? validationError}</Text> : null}

        <Text style={styles.privacy}>Privacy: your visit reason is sensitive health information. It stays in temporary app memory until review, is not included in route parameters or persistent storage, and is not sent to analytics by this screen. The review step sends it with the doctor and selected time to the authenticated appointment API.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Review appointment request" accessibilityState={{ disabled: loading || Boolean(loadError) || !slot || !profile?.profile?.fullName?.trim() || Boolean(validationError) }} disabled={loading || Boolean(loadError) || !slot || !profile?.profile?.fullName?.trim() || Boolean(validationError)} onPress={continueToReview} style={[styles.action, (loading || Boolean(loadError) || !slot || !profile?.profile?.fullName?.trim() || Boolean(validationError)) && styles.actionDisabled]}><Text style={styles.actionText}>Review request</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
