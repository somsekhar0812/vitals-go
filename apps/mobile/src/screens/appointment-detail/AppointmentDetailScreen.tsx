import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import { directionsUrl, safeEmailAddress, safePhoneNumber } from "@/screens/hospital-clinic-details/hospital-clinic-details.logic";
import { getHospitalClinicDetails } from "@/screens/hospital-clinic-details/hospital-clinic-details.service";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";
import { appointmentDetailErrorMessage, getAppointmentDetail } from "./appointment-detail.service";
import { appointmentStatusLabel, canCancelAppointment, canShowConfirmedActions } from "./appointment-detail.logic";
import { styles } from "./appointment-detail.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function AppointmentDetailScreen() {
  const params = useLocalSearchParams<{ appointmentId?: string | string[] }>();
  const appointmentId = param(params.appointmentId);
  const [record, setRecord] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contact, setContact] = useState<{ phone: string | null; email: string | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setContact(null);
    getAppointmentDetail(appointmentId, controller.signal)
      .then((item) => {
        setRecord(item);
        if (canShowConfirmedActions(item)) {
          getHospitalClinicDetails(item.hospitalId, controller.signal).then((result) => {
            if (!controller.signal.aborted) setContact({ phone: safePhoneNumber(result.hospital.phone), email: safeEmailAddress(result.hospital.email) });
          }).catch(() => { if (!controller.signal.aborted) setContact({ phone: null, email: null }); });
        }
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) { setRecord(null); setError(appointmentDetailErrorMessage(cause)); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [appointmentId, reload]);

  const refresh = useCallback(() => setReload((count) => count + 1), []);
  const confirmed = record ? canShowConfirmedActions(record) : false;
  const phone = contact?.phone;
  const email = contact?.email;

  const openLink = async (url: string, message: string) => {
    try { await Linking.openURL(url); }
    catch { setActionError(message); }
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Appointment details</Text>
    <Text style={styles.intro}>Status and actions reflect the appointment and facility data returned by the service.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading appointment details…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} disabled={loading} onPress={refresh} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {record ? <>
      <Text accessibilityLiveRegion="polite" style={[styles.status, record.source === "synthetic-demo" && styles.demo]}>{appointmentStatusLabel(record)}</Text>
      <Text style={styles.note}>{record.status.toLowerCase() === "cancelled" ? "This appointment record is cancelled." : record.status.toLowerCase() === "expired" ? "This appointment record has expired." : record.source === "synthetic-demo" ? "DEMO REQUEST · This request is not a confirmed appointment." : confirmed ? "Appointment confirmed by the booking service." : "The appointment is not confirmed."}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Reference</Text><Text style={styles.value}>{record.reference}</Text>
        <Text style={styles.label}>Facility</Text><Text style={styles.value}>{record.hospital.name}</Text><Text style={styles.value}>{record.hospital.address}, {record.hospital.city}</Text>
        <Text style={styles.label}>Provider</Text><Text style={styles.value}>{record.doctorName}</Text>
        <Text style={styles.label}>Date and time</Text><Text style={styles.value}>{dateLabel(record.date)} · {record.startTime}–{record.endTime} · {record.timezone}</Text>
        <Text style={styles.label}>Instructions</Text><Text style={styles.value}>{record.message || "No preparation instructions were supplied by the appointment service."}</Text>
      </View>
      {confirmed ? <>
        <Text accessibilityRole="header" style={styles.section}>Facility actions</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Directions to ${record.hospital.name}`} onPress={() => void openLink(directionsUrl(record.hospital.address, record.hospital.city), "Directions could not be opened. Use the facility address above.")} style={styles.action}><Text style={styles.actionText}>Directions</Text></Pressable>
        {phone ? <Pressable accessibilityRole="button" accessibilityLabel={`Call ${record.hospital.name}`} onPress={() => void openLink(`tel:${phone}`, "The phone call could not be started.")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Call facility</Text></Pressable> : null}
        {email ? <Pressable accessibilityRole="button" accessibilityLabel={`Email ${record.hospital.name}`} onPress={() => void openLink(`mailto:${email}`, "The email app could not be opened.")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Email facility</Text></Pressable> : null}
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/reschedule-flow/[appointmentId]", params: { appointmentId: record.id } })} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Reschedule appointment</Text></Pressable>
      </> : <Text style={styles.note}>Directions and facility contact actions are available only after the appointment is confirmed.</Text>}
      {canCancelAppointment(record) ? <>
        <Text style={styles.note}>The service permits cancellation while this request is pending, or before a confirmed appointment starts.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/cancellation-flow/[appointmentId]", params: { appointmentId: record.id } })} style={[styles.action, styles.destructive]}><Text style={styles.destructiveText}>Cancel appointment</Text></Pressable>
      </> : null}
      <Text style={styles.note}>Rescheduling is unavailable through the current appointment service.</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} disabled={loading} onPress={refresh} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Refresh status</Text></Pressable>
    </> : null}
    {actionError ? <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text> : null}
    <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/bookings")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to My Journey</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
