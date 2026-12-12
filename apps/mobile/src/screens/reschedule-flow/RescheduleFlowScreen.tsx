import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";
import { appointmentDetailErrorMessage, getAppointmentDetail } from "@/screens/appointment-detail/appointment-detail.service";
import { appointmentStatusLabel } from "@/screens/appointment-detail/appointment-detail.logic";
import { rescheduleUnavailableMessage } from "./reschedule-flow.logic";
import { styles } from "./reschedule-flow.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function RescheduleFlowScreen() {
  const params = useLocalSearchParams<{ appointmentId?: string | string[] }>();
  const appointmentId = param(params.appointmentId);
  const [record, setRecord] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setRecord(null);
    getAppointmentDetail(appointmentId, controller.signal)
      .then(setRecord)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(appointmentDetailErrorMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [appointmentId, retry]);

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Reschedule appointment</Text>
    <Text style={styles.intro}>Your existing appointment remains unchanged unless the appointment service confirms a replacement.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking appointment status…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {record ? <>
      <View style={styles.card}>
        <Text style={styles.label}>Current status</Text><Text style={styles.value}>{appointmentStatusLabel(record)}</Text>
        <Text style={styles.label}>Reference</Text><Text style={styles.value}>{record.reference}</Text>
        <Text style={styles.label}>Facility</Text><Text style={styles.value}>{record.hospital.name} · {record.hospital.city}</Text>
        <Text style={styles.label}>Current time</Text><Text style={styles.value}>{dateLabel(record.date)} · {record.startTime}–{record.endTime} · {record.timezone}</Text>
      </View>
      <Text accessibilityRole="alert" style={styles.notice}>{rescheduleUnavailableMessage(record)}</Text>
      <Text style={styles.note}>The available scheduling API only lists time slots. It cannot revalidate and replace this appointment on the server, so no replacement selection or confirmation is offered.</Text>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to appointment</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
