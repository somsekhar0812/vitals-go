import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { dateLabel, upcomingDates, type DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";
import { getDoctorProfile, type DoctorProfile } from "@/screens/doctor-profile/doctor-profile.service";
import { freshnessLabel, freshAvailableSlots, recheckedSlot } from "./appointment-date-time.logic";
import { getDoctorSchedule, type DoctorSchedule } from "./appointment-date-time.service";
import { styles } from "./appointment-date-time.styles";

function first(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function AppointmentDateTimeScreen() {
  const params = useLocalSearchParams<{ doctorId?: string | string[] }>();
  const doctorId = first(params.doctorId);
  const dates = useMemo(() => upcomingDates(), []);
  const [date, setDate] = useState(dates[0] ?? "");
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [profileRetry, setProfileRetry] = useState(0);
  const [schedule, setSchedule] = useState<DoctorSchedule | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [rechecking, setRechecking] = useState(false);
  const [recheckError, setRecheckError] = useState(false);
  const [recheckMessage, setRecheckMessage] = useState<string | null>(null);
  const [recheckedSlotId, setRecheckedSlotId] = useState<string | null>(null);
  const recheckGuard = useRef(false);
  const recheckController = useRef<AbortController | null>(null);

  useEffect(() => () => recheckController.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();
    setDoctor(null);
    setProfileError(false);
    getDoctorProfile(doctorId, controller.signal)
      .then(setDoctor)
      .catch(() => { if (!controller.signal.aborted) setProfileError(true); });
    return () => controller.abort();
  }, [doctorId, profileRetry]);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setSchedule(null);
    setSlots([]);
    setSelectedId(null);
    setRecheckError(false);
    setRecheckMessage(null);
    setRecheckedSlotId(null);
    getDoctorSchedule(doctorId, date, controller.signal)
      .then((result) => { setSchedule(result); setSlots(result.items); })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [doctorId, date, retry]);

  const available = useMemo(() => freshAvailableSlots(slots), [slots]);
  const selected = available.find((slot) => slot.id === selectedId) ?? null;

  const recheck = async () => {
    if (!selected || recheckGuard.current) return;
    recheckGuard.current = true;
    setRechecking(true);
    setRecheckError(false);
    setRecheckMessage(null);
    const controller = new AbortController();
    recheckController.current = controller;
    try {
      const result = await getDoctorSchedule(doctorId, date, controller.signal);
      setSchedule(result);
      setSlots(result.items);
      if (recheckedSlot(result.items, selected.id)) {
        setRecheckedSlotId(selected.id);
        setRecheckMessage("The scheduling source still lists this time. Availability is not provider-confirmed, and no booking request has been made.");
      } else {
        setRecheckedSlotId(null);
        setSelectedId(null);
        setRecheckMessage("This time is no longer listed as available. Choose another time.");
      }
    } catch {
      if (!controller.signal.aborted) setRecheckError(true);
    } finally {
      if (!controller.signal.aborted) {
        recheckGuard.current = false;
        recheckController.current = null;
        setRechecking(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to doctor profile" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Appointment date & time</Text>
        </View>
        {profileError ? <><Text accessibilityRole="alert" style={styles.error}>Doctor details could not be loaded.</Text><Pressable accessibilityRole="button" onPress={() => setProfileRetry((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry doctor details</Text></Pressable></> : null}
        {doctor ? <View style={styles.doctor}><Text style={styles.doctorName}>{doctor.name}</Text><Text style={styles.doctorMeta}>{doctor.specialty?.name ?? "Specialty not provided"} · {doctor.hospital.name}, {doctor.hospital.city}</Text>{doctor.isDemo ? <Text style={styles.doctorMeta}>DEMO PROFILE · synthetic provider record</Text> : null}</View> : null}

        <Text accessibilityRole="header" style={styles.section}>Choose a date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates} accessibilityLabel="Available appointment dates">
          {dates.map((item) => <Pressable key={item} disabled={rechecking} accessibilityRole="button" accessibilityLabel={`Show times for ${dateLabel(item)}`} accessibilityState={{ selected: date === item, disabled: rechecking }} onPress={() => setDate(item)} style={[styles.date, date === item && styles.dateSelected, rechecking && styles.actionDisabled]}><Text style={[styles.dateText, date === item && styles.dateTextSelected]}>{dateLabel(item)}</Text></Pressable>)}
        </ScrollView>

        <Text accessibilityRole="header" style={styles.section}>Available times</Text>
        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading schedule…</Text> : null}
        {error ? <><Text accessibilityRole="alert" style={styles.error}>Schedule could not be loaded. Check your connection and retry.</Text><Pressable accessibilityRole="button" onPress={() => setRetry((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry schedule</Text></Pressable></> : null}
        {!loading && !error && available.length === 0 ? <Text style={styles.note}>No available times are listed for this date.</Text> : null}
        {available.map((slot) => <Pressable key={slot.id} disabled={rechecking} accessibilityRole="button" accessibilityLabel={`${dateLabel(date)}, ${slot.startTime} to ${slot.endTime}, ${slot.timezone}`} accessibilityState={{ selected: selectedId === slot.id, disabled: rechecking }} onPress={() => { setSelectedId(slot.id); setRecheckedSlotId(null); setRecheckMessage(null); setRecheckError(false); }} style={[styles.slot, selectedId === slot.id && styles.slotSelected, rechecking && styles.actionDisabled]}><Text style={styles.slotTime}>{slot.startTime}–{slot.endTime}</Text><Text style={styles.slotMeta}>{slot.timezone} · {slot.source}</Text></Pressable>)}

        {schedule ? <Text style={styles.note}>{freshnessLabel(schedule.freshness)} Source: {schedule.source}.</Text> : null}
        {schedule?.isDemo ? <Text style={styles.disclosure}>DEMO SCHEDULE DATA · listed times are synthetic.</Text> : null}
        {schedule?.note ? <Text style={styles.disclosure}>{schedule.note}</Text> : null}
        {selected ? <Pressable accessibilityRole="button" accessibilityLabel="Recheck selected appointment time" accessibilityState={{ disabled: rechecking }} disabled={rechecking} onPress={() => void recheck()} style={[styles.action, rechecking && styles.actionDisabled]}><Text style={styles.actionText}>{rechecking ? "Rechecking…" : "Recheck selected time"}</Text></Pressable> : null}
        {recheckError ? <><Text accessibilityRole="alert" style={styles.error}>The selected time could not be rechecked. It remains unconfirmed; retry before proceeding.</Text><Pressable accessibilityRole="button" disabled={rechecking} onPress={() => void recheck()} style={styles.retry}><Text style={styles.link}>Retry recheck</Text></Pressable></> : null}
        {recheckMessage ? <Text accessibilityLiveRegion="polite" style={styles.note}>{recheckMessage}</Text> : null}
        {selected && recheckedSlotId === selected.id ? <Pressable accessibilityRole="button" accessibilityLabel="Continue to patient details" onPress={() => router.push({ pathname: "/booking-patient-details", params: { doctorId, slotId: selected.id, date } })} style={styles.action}><Text style={styles.actionText}>Continue to patient details</Text></Pressable> : null}
        <Text style={styles.disclosure}>Rechecking only refreshes the schedule listing. It does not reserve a slot or create a booking. The current scheduling source does not confirm provider availability.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
