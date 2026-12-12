import { useEffect, useRef, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { bookingExceptionKind, type BookingExceptionKind } from "@/screens/booking-exception-states/booking-exception-states.logic";
import type { Profile } from "@vitalsgo/contracts";
import { dateLabel, type DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";
import { getDoctorProfile, type DoctorProfile } from "@/screens/doctor-profile/doctor-profile.service";
import { getHospitalClinicDetails, type HospitalClinicDetails } from "@/screens/hospital-clinic-details/hospital-clinic-details.service";
import { getDoctorSchedule } from "@/screens/appointment-date-time/appointment-date-time.service";
import { readVisitReasonDraft, clearVisitReasonDraft } from "@/screens/booking-patient-details/booking-review-draft";
import { validateVisitReason } from "@/screens/booking-patient-details/booking-patient-details.logic";
import { bookingErrorMessage, loadBookingProfile, sendAppointmentRequest } from "@/screens/booking-patient-details/booking-patient-details.service";
import { unavailableChargeLabel } from "./review-and-confirm-booking.logic";
import { styles } from "./review-and-confirm-booking.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function ReviewAndConfirmBookingScreen() {
  const params = useLocalSearchParams<{ doctorId?: string | string[]; slotId?: string | string[]; date?: string | string[] }>();
  const doctorId = param(params.doctorId);
  const slotId = param(params.slotId);
  const date = param(params.date);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [facility, setFacility] = useState<HospitalClinicDetails["hospital"] | null>(null);
  const [slot, setSlot] = useState<DoctorSlot | null>(null);
  const [reason] = useState(() => readVisitReasonDraft());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryLoad, setRetryLoad] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submitGuard = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    setProfile(null);
    setDoctor(null);
    setFacility(null);
    setSlot(null);
    Promise.all([
      loadBookingProfile(),
      getDoctorProfile(doctorId, controller.signal),
      getDoctorSchedule(doctorId, date, controller.signal)
    ]).then(async ([account, provider, schedule]) => {
      if (controller.signal.aborted) return;
      const facilityDetails = await getHospitalClinicDetails(provider.hospital.id, controller.signal);
      if (controller.signal.aborted) return;
      setProfile(account);
      setDoctor(provider);
      setFacility(facilityDetails.hospital);
      const currentSlot = schedule.items.find((item) => item.id === slotId && item.available) ?? null;
      setSlot(currentSlot);
      if (!currentSlot) setLoadError("The selected time is no longer listed. Return to the schedule and choose another time.");
      if (!reason) setLoadError("Visit details are no longer in memory. Return to the patient details screen and enter them again.");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setLoadError(bookingErrorMessage(error));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [doctorId, slotId, date, retryLoad, reason]);

  const submit = async () => {
    if (submitGuard.current || submitting || !reason || validateVisitReason(reason)) return;
    submitGuard.current = true;
    setSubmitting(true);
    try {
      const response = await sendAppointmentRequest({ doctorId, slotId, date, reason });
      clearVisitReasonDraft();
      if (response.appointment.status.toLowerCase() === "confirmed") {
        router.replace({ pathname: "/booking-success", params: { appointmentId: response.appointment.id } });
      } else {
        router.replace({ pathname: "/booking-exception-states", params: { state: "pending-confirmation", appointmentId: response.appointment.id } });
      }
    } catch (error) {
      const state: BookingExceptionKind = bookingExceptionKind(error);
      router.replace({ pathname: "/booking-exception-states", params: { state, doctorId, slotId, date } });
    } finally {
      submitGuard.current = false;
      setSubmitting(false);
    }
  };

  const canSubmit = Boolean(profile?.profile?.fullName?.trim() && doctor && slot && reason && !validateVisitReason(reason) && !loading && !loadError);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to patient details" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Review and confirm</Text>
        </View>
        <Text style={styles.intro}>Check these details before sending your appointment request.</Text>

        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Refreshing appointment and patient details…</Text> : null}
        {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={() => setRetryLoad((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry details</Text></Pressable><Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.retry}><Text style={styles.link}>Return to patient details</Text></Pressable></> : null}

        {doctor && facility && slot ? <>
          <Text accessibilityRole="header" style={styles.section}>Provider and visit</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Facility</Text><Text style={styles.value}>{facility.name}</Text><Text style={styles.value}>{facility.address} · {facility.city}</Text>
            <View style={styles.divider} />
            <Text style={styles.label}>Doctor</Text><Text style={styles.value}>{doctor.name}</Text>
            <View style={styles.divider} />
            <Text style={styles.label}>Specialty</Text><Text style={styles.value}>{doctor.specialty?.name ?? "Not supplied"}</Text>
            <Text style={styles.label}>Service</Text><Text style={styles.value}>No separate service selection was supplied.</Text>
            <View style={styles.divider} />
            <Text style={styles.label}>Selected time</Text><Text style={styles.value}>{dateLabel(date)} · {slot.startTime}–{slot.endTime} · {slot.timezone}</Text>
            <Text style={styles.note}>Schedule source listing · availability is not provider-confirmed.</Text>
          </View>
        </> : null}

        {profile?.profile?.fullName ? <>
          <Text accessibilityRole="header" style={styles.section}>Patient details</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Traveler account</Text><Text style={styles.value}>{profile.profile.fullName}</Text>
            <Text style={styles.label}>Contact</Text><Text style={styles.value}>{[profile.email, profile.phone].filter(Boolean).join(" · ") || "Not supplied"}</Text>
            <Text style={styles.label}>Visit reason</Text><Text style={styles.value}>{reason || "Not supplied"}</Text>
          </View>
        </> : null}
        {profile && !profile.profile?.fullName?.trim() ? <><Text accessibilityRole="alert" style={styles.error}>Your traveler profile needs a name before an appointment request can be sent.</Text><Pressable accessibilityRole="button" onPress={() => router.push("/profile-setup")} style={styles.retry}><Text style={styles.link}>Complete traveler profile</Text></Pressable></> : null}

        <Text accessibilityRole="header" style={styles.section}>Fees and policies</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Consultation fee</Text><Text style={styles.value}>{unavailableChargeLabel(null)}</Text>
          <View style={styles.divider} />
          <Text style={styles.label}>Cancellation and booking policy</Text><Text style={styles.value}>Not supplied by the current provider or booking API.</Text>
        </View>
        <Text style={styles.pending}>The schedule is not provider-confirmed. The current appointment API creates a demo request only; it does not confirm an appointment or quoted fee.</Text>

        <Pressable accessibilityRole="button" accessibilityLabel={submitting ? "Submitting appointment request" : "Submit appointment request"} accessibilityState={{ disabled: !canSubmit || submitting }} disabled={!canSubmit || submitting} onPress={() => void submit()} style={[styles.action, (!canSubmit || submitting) && styles.actionDisabled]}><Text style={styles.actionText}>{submitting ? "Submitting…" : "Submit appointment request"}</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
