import { useEffect, useRef, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";
import { appointmentStatusLabel } from "@/screens/appointment-detail/appointment-detail.logic";
import { appointmentDetailErrorMessage, getAppointmentDetail } from "@/screens/appointment-detail/appointment-detail.service";
import { readVisitReasonDraft, clearVisitReasonDraft } from "@/screens/booking-patient-details/booking-review-draft";
import { bookingErrorMessage, sendAppointmentRequest } from "@/screens/booking-patient-details/booking-patient-details.service";
import { bookingExceptionKind, exceptionMessage, exceptionTitle, type BookingExceptionKind } from "./booking-exception-states.logic";
import { styles } from "./booking-exception-states.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }
function stateParam(value: string | string[] | undefined): BookingExceptionKind {
  const state = param(value);
  return state === "unavailable-slot" || state === "pending-confirmation" || state === "timeout" ? state : "booking-failure";
}

export function BookingExceptionStatesScreen() {
  const params = useLocalSearchParams<{ state?: string | string[]; appointmentId?: string | string[]; doctorId?: string | string[]; slotId?: string | string[]; date?: string | string[] }>();
  const [state, setState] = useState(() => stateParam(params.state));
  const [record, setRecord] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const retryGuard = useRef(false);
  const appointmentId = param(params.appointmentId);
  const doctorId = param(params.doctorId);
  const slotId = param(params.slotId);
  const date = param(params.date);

  useEffect(() => {
    if (state !== "pending-confirmation" || !appointmentId) return;
    const controller = new AbortController();
    setLoading(true); setError(null);
    getAppointmentDetail(appointmentId, controller.signal)
      .then(setRecord)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(appointmentDetailErrorMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [state, appointmentId, retry]);

  const retrySafely = async () => {
    if (retryGuard.current || retrying) return;
    const reason = readVisitReasonDraft();
    if (!reason) {
      router.replace({ pathname: "/booking-patient-details", params: { doctorId, slotId, date } });
      return;
    }
    if (!doctorId || !slotId || !date) {
      setError("Booking details are missing. Return to My Journey and start the request again.");
      return;
    }
    retryGuard.current = true; setRetrying(true); setError(null);
    try {
      const result = await sendAppointmentRequest({ doctorId, slotId, date, reason });
      clearVisitReasonDraft();
      router.replace({ pathname: "/booking-success", params: { appointmentId: result.appointment.id } });
    } catch (cause) {
      setState(bookingExceptionKind(cause));
      setError(bookingErrorMessage(cause));
    } finally { retryGuard.current = false; setRetrying(false); }
  };

  const chooseAnotherTime = () => {
    if (!doctorId) { router.replace("/(tabs)/bookings"); return; }
    router.replace({ pathname: "/appointment-date-time/[doctorId]", params: { doctorId } });
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>{exceptionTitle(state)}</Text>
    <Text style={styles.intro}>The appointment service is the source of truth for request status.</Text>
    {state === "pending-confirmation" && appointmentId ? <>
      {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking request status…</Text> : null}
      {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry status check</Text></Pressable></> : null}
      {record ? <View style={styles.card}>
        <Text style={styles.label}>Status</Text><Text style={styles.value}>{appointmentStatusLabel(record)}</Text>
        <Text style={styles.label}>Reference</Text><Text style={styles.value}>{record.reference}</Text>
        <Text style={styles.label}>Facility</Text><Text style={styles.value}>{record.hospital.name} · {record.hospital.city}</Text>
        <Text style={styles.label}>Appointment time</Text><Text style={styles.value}>{dateLabel(record.date)} · {record.startTime}–{record.endTime} · {record.timezone}</Text>
        {record.source === "synthetic-demo" ? <Text style={styles.notice}>DEMO REQUEST · This is not a provider-confirmed appointment.</Text> : null}
      </View> : null}
      {record ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{exceptionMessage(state)}</Text> : null}
      <Text style={styles.note}>Refresh checks status only. It does not submit another booking request.</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Refresh status</Text></Pressable>
    </> : <>
      <Text accessibilityRole="alert" style={styles.notice}>{exceptionMessage(state)}</Text>
      {state === "timeout" ? <Text style={styles.note}>Retry checks for an existing matching request before it can send again. Keep this screen open if the connection is unstable.</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {state === "unavailable-slot" ? <Pressable accessibilityRole="button" onPress={chooseAnotherTime} style={styles.action}><Text style={styles.actionText}>Choose another time</Text></Pressable> : <Pressable accessibilityRole="button" accessibilityState={{ disabled: retrying }} disabled={retrying} onPress={() => void retrySafely()} style={[styles.action, retrying && styles.disabled]}><Text style={styles.actionText}>{retrying ? "Checking for an existing request…" : "Retry safely"}</Text></Pressable>}
    </>}
    <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/bookings")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Go to My Journey</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
