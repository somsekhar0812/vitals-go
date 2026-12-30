import { useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { Choices } from "@/components/Choices";
import { appointmentStatusLabel } from "@/screens/appointment-detail/appointment-detail.logic";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";
import { dateLabel, upcomingDates, type DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction, useLoad } from "@/utils/use-request";
import { rescheduleProblem } from "./reschedule-flow.logic";
import { styles } from "./reschedule-flow.styles";

export function RescheduleFlowScreen() {
  const { appointmentId = "" } = useLocalSearchParams<{ appointmentId?: string }>();
  const dates = useMemo(() => upcomingDates(), []);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [slotId, setSlotId] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const { data: record, error: loadError, reload } = useLoad(async (signal) => (await authenticatedApi(signal)).appointments.get<BookingRecord>(appointmentId));
  const problem = record ? rescheduleProblem(record) : null;

  const chooseDate = (next: string) => {
    if (!record) return;
    setDate(next);
    setSlotId(null);
    setSlots([]);
    void run(async () => {
      const page = await (await authenticatedApi()).doctors.slots<DoctorSlot>(record.doctorId, next);
      setSlots(page.items.filter((slot) => slot.available));
    });
  };
  const save = async () => {
    if (!date || !slotId) return;
    const moved = await run(async () => { await (await authenticatedApi()).appointments.reschedule(appointmentId, { slotId, date }); });
    if (moved) router.replace("/(tabs)/bookings");
    else setSlotId(null);
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Move your appointment</Text>
    <Text style={styles.intro}>You keep your current time until the new one is saved.</Text>
    {!record && !loadError ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading…</Text> : null}
    {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={reload} style={styles.action}><Text style={styles.actionText}>Try again</Text></Pressable></> : null}
    {record ? <View style={styles.card}>
      <Text style={styles.label}>Now</Text><Text style={styles.value}>{dateLabel(record.date)} · {record.startTime}–{record.endTime}</Text>
      <Text style={styles.label}>With</Text><Text style={styles.value}>{record.doctorName} · {record.hospital.name}</Text>
      <Text style={styles.label}>Status</Text><Text style={styles.value}>{appointmentStatusLabel(record)}</Text>
    </View> : null}
    {problem ? <Text accessibilityRole="alert" style={styles.notice}>{problem}</Text> : null}
    {record && !problem ? <>
      <Choices label="New day" options={dates.map((value) => ({ value, label: dateLabel(value) }))} value={date} onChange={chooseDate} disabled={busy} />
      {date && slots.length > 0 ? <Choices label="New time" options={slots.map((slot) => ({ value: slot.id, label: `${slot.startTime}–${slot.endTime}` }))} value={slotId} onChange={setSlotId} disabled={busy} /> : null}
      {date && !busy && !error && slots.length === 0 ? <Text style={styles.note}>No free times on this day. Try another.</Text> : null}
      {record.status.toLowerCase() === "confirmed" ? <Text style={styles.note}>The hospital will need to confirm the new time.</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || !slotId }} disabled={busy || !slotId} onPress={() => void save()} style={[styles.action, (busy || !slotId) && { opacity: 0.5 }]}><Text style={styles.actionText}>{busy ? "Please wait…" : "Save new time"}</Text></Pressable>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Keep current time</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
