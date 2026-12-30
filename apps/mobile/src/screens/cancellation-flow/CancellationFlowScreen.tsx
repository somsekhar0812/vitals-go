import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";
import { appointmentDetailErrorMessage, cancelAppointmentRequest, getAppointmentDetail } from "@/screens/appointment-detail/appointment-detail.service";
import { appointmentStatusLabel } from "@/screens/appointment-detail/appointment-detail.logic";
import { canCancel, cancellationResultMessage } from "./cancellation-flow.logic";
import { styles } from "./cancellation-flow.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function CancellationFlowScreen() {
  const params = useLocalSearchParams<{ appointmentId?: string | string[] }>();
  const appointmentId = param(params.appointmentId);
  const [record, setRecord] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(null);
    getAppointmentDetail(appointmentId, controller.signal)
      .then(setRecord)
      .catch((cause: unknown) => { if (!controller.signal.aborted) { setRecord(null); setError(appointmentDetailErrorMessage(cause)); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [appointmentId, retry]);

  const cancel = async () => {
    if (!record || !canCancel(record) || submittingRef.current) return;
    submittingRef.current = true; setSubmitting(true); setError(null); setResult(null);
    const controller = new AbortController();
    try {
      const updated = await cancelAppointmentRequest(record.id, controller.signal);
      setRecord(updated);
      setResult(cancellationResultMessage(updated));
    } catch (cause) {
      try {
        const current = await getAppointmentDetail(record.id, controller.signal);
        setRecord(current);
        setResult(current.status.toLowerCase() === "cancelled" ? cancellationResultMessage(current) : null);
        if (current.status.toLowerCase() !== "cancelled") setError(appointmentDetailErrorMessage(cause));
      } catch {
        setError(appointmentDetailErrorMessage(cause));
      }
    } finally { submittingRef.current = false; setSubmitting(false); }
  };

  const requestConfirmation = () => Alert.alert(
    "Confirm cancellation",
    "Cancel this appointment? The service will return the resulting status. No refund or other cancellation terms were supplied.",
    [
      { text: "Keep appointment", style: "cancel" },
      { text: "Confirm cancellation", style: "destructive", onPress: () => { void cancel(); } }
    ]
  );

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Cancel appointment</Text>
    <Text style={styles.intro}>Review the appointment and server-supported cancellation terms before confirming.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking appointment status…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: loading || submitting }} disabled={loading || submitting} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry status check</Text></Pressable></> : null}
    {record ? <>
      <View style={styles.card}>
        <Text style={styles.label}>Current status</Text><Text style={styles.value}>{appointmentStatusLabel(record)}</Text>
        <Text style={styles.label}>Reference</Text><Text style={styles.value}>{record.reference}</Text>
        <Text style={styles.label}>Facility</Text><Text style={styles.value}>{record.hospital.name} · {record.hospital.city}</Text>
        <Text style={styles.label}>Appointment time</Text><Text style={styles.value}>{dateLabel(record.date)} · {record.startTime}–{record.endTime} · {record.timezone}</Text>
      </View>
      {record.source === "synthetic-demo" ? <Text style={styles.notice}>DEMO REQUEST · This is not a provider-confirmed appointment.</Text> : null}
      <Text style={styles.policy}>Cancellation eligibility: the server allows cancellation of a pending request, or of a confirmed appointment before it starts. It provides no fee or refund policy.</Text>
      <Text style={styles.note}>The cancellation endpoint does not accept a reason. No reason will be collected or sent. Refund eligibility is not supplied.</Text>
      {!canCancel(record) && !result ? <Text accessibilityRole="alert" style={styles.notice}>This appointment is not currently eligible for cancellation according to its server status.</Text> : null}
      {result ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{result}</Text> : null}
      {canCancel(record) ? <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitting }} disabled={submitting} onPress={requestConfirmation} style={[styles.action, styles.destructive]}><Text style={styles.destructiveText}>{submitting ? "Cancelling…" : "Review and confirm cancellation"}</Text></Pressable> : null}
      {result ? <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/bookings")} style={styles.action}><Text style={styles.actionText}>Return to My Journey</Text></Pressable> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading || submitting }} disabled={loading || submitting} onPress={() => setRetry((count) => count + 1)} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Refresh status</Text></Pressable>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
