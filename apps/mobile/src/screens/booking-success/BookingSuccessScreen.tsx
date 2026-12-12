import { useEffect, useState } from "react";
import { Linking, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import { directionsUrl } from "@/screens/hospital-clinic-details/hospital-clinic-details.logic";
import { isConfirmedBooking, bookingStatusMessage } from "./booking-success.logic";
import { bookingStatusErrorMessage, getBookingRecord, type BookingRecord } from "./booking-success.service";
import { styles } from "./booking-success.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function BookingSuccessScreen() {
  const params = useLocalSearchParams<{ appointmentId?: string | string[] }>();
  const appointmentId = param(params.appointmentId);
  const [record, setRecord] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setRecord(null);
    getBookingRecord(appointmentId, controller.signal)
      .then(setRecord)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(bookingStatusErrorMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [appointmentId, retry]);

  const confirmed = record ? isConfirmedBooking(record) : false;
  const openDirections = async () => {
    if (!record || !confirmed) return;
    setActionError(null);
    try {
      await Linking.openURL(directionsUrl(record.hospital.address, record.hospital.city));
    } catch {
      setActionError("Directions could not be opened on this device. Use the facility address shown above.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>{confirmed ? "Appointment confirmed" : "Appointment status"}</Text>
        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking the appointment service…</Text> : null}
        {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Refresh status</Text></Pressable></> : null}
        {record ? <>
          <Text accessibilityLiveRegion="polite" style={[styles.status, !confirmed && styles.pending]}>{bookingStatusMessage(record)}</Text>
          <Text style={styles.note}>{record.source === "synthetic-demo" ? "DEMO REQUEST · not a confirmed booking" : `Status source · ${record.source}`}</Text>
          <View style={styles.card}>
            <Text style={styles.label}>{confirmed ? "Reference number" : "Request reference"}</Text>
            <Text style={styles.value}>{record.reference}</Text>
            <Text style={styles.label}>Status</Text>
            <Text style={styles.value}>{record.status}</Text>
          </View>
          {confirmed ? <>
            <Text accessibilityRole="header" style={styles.section}>Confirmed appointment</Text>
            <View style={styles.card}>
              <Text style={styles.label}>Facility</Text><Text style={styles.value}>{record.hospital.name}</Text><Text style={styles.value}>{record.hospital.address} · {record.hospital.city}</Text>
              <Text style={styles.label}>Doctor</Text><Text style={styles.value}>{record.doctorName}</Text>
              <Text style={styles.label}>Service</Text><Text style={styles.value}>Service details are not supplied by the appointment response.</Text>
              <Text style={styles.label}>Date and time</Text><Text style={styles.value}>{dateLabel(record.date)} · {record.startTime}–{record.endTime} · {record.timezone}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Open directions to ${record.hospital.name}`} onPress={() => void openDirections()} style={styles.action}><Text style={styles.actionText}>Directions</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/bookings")} style={[styles.action, styles.actionSecondary]}><Text style={styles.actionSecondaryText}>View My Journey</Text></Pressable>
            <Text style={styles.note}>Bring any documents requested by the provider. Check with the facility if you need preparation instructions; none were supplied by the booking service.</Text>
          </> : <>
            <Text style={styles.note}>Appointment details and directions are shown only after the booking service confirms the appointment. Refresh to check for a status update.</Text>
            <Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={[styles.action, loading && { opacity: 0.55 }]}><Text style={styles.actionText}>Refresh status</Text></Pressable>
          </>}
        </> : null}
        {actionError ? <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text> : null}
        <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/home")} style={[styles.action, styles.actionSecondary]}><Text style={styles.actionSecondaryText}>Go to Home</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
