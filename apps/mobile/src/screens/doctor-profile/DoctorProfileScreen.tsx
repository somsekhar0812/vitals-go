import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getDoctorProfile, type DoctorProfile } from "./doctor-profile.service";
import { styles } from "./doctor-profile.styles";

export function DoctorProfileScreen() {
  const { doctorId } = useLocalSearchParams<{ doctorId?: string | string[] }>();
  const id = Array.isArray(doctorId) ? doctorId[0] ?? "" : doctorId ?? "";
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [profileRetry, setProfileRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setProfileLoading(true);
    setProfileError(false);
    setDoctor(null);
    getDoctorProfile(id, controller.signal)
      .then(setDoctor)
      .catch(() => { if (!controller.signal.aborted) setProfileError(true); })
      .finally(() => { if (!controller.signal.aborted) setProfileLoading(false); });
    return () => controller.abort();
  }, [id, profileRetry]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to doctor search results" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Doctor profile</Text>
        </View>
        {profileLoading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading doctor profile…</Text> : null}
        {profileError ? <><Text accessibilityRole="alert" style={styles.error}>Doctor details could not be loaded. Check your connection and try again.</Text><Pressable accessibilityRole="button" onPress={() => setProfileRetry((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry</Text></Pressable></> : null}
        {doctor ? (
          <>
            <View style={styles.hero}>
              <Text accessibilityRole="header" style={styles.name}>{doctor.name}</Text>
              {doctor.specialty?.id ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`View ${doctor.specialty.name} specialty details`} onPress={() => router.push({ pathname: "/specialty-service-detail", params: { specialtyId: doctor.specialty?.id, specialtyName: doctor.specialty?.name } })}>
                  <Text style={[styles.specialty, styles.link]}>{doctor.specialty.name}</Text>
                </Pressable>
              ) : <Text style={styles.specialty}>Specialty not provided</Text>}
              {doctor.isDemo ? <Text style={styles.demo}>Sample doctor · not real</Text> : null}
              {doctor.status === "VERIFIED" && !doctor.isDemo ? <Text style={styles.verified}>VitalsGo listing · Verified</Text> : null}
            </View>

            <Text accessibilityRole="header" style={styles.section}>Qualifications</Text>
            <Text style={styles.body}>{doctor.qualifications?.trim() || "Not provided in the doctor profile."}</Text>

            <Text accessibilityRole="header" style={styles.section}>Languages</Text>
            {doctor.languages?.length ? <Text style={styles.body}>{doctor.languages.join(", ")}</Text> : <Text style={styles.body}>Not provided in the doctor profile.</Text>}

            <Text accessibilityRole="header" style={styles.section}>Facility affiliation</Text>
            {doctor.hospital?.name ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`View ${doctor.hospital.name} facility details`} onPress={() => router.push({ pathname: "/hospital-clinic-details/[hospitalId]", params: { hospitalId: doctor.hospital.id } })} style={styles.facility}>
                <Text style={styles.facilityName}>{doctor.hospital.name}</Text>
                <Text style={styles.body}>{doctor.hospital.city}</Text>
                <Text style={styles.link}>View facility details</Text>
              </Pressable>
            ) : <Text style={styles.body}>Facility affiliation not provided.</Text>}

            <Text accessibilityRole="header" style={styles.section}>Appointments</Text>
            <Text style={styles.body}>Check scheduling records for a date. Listed times are synthetic and are not provider-confirmed.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose appointment date and time" onPress={() => router.push({ pathname: "/appointment-date-time/[doctorId]", params: { doctorId: doctor.id } })} style={styles.primaryAction}>
              <Text style={styles.primaryText}>Choose date and time</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
