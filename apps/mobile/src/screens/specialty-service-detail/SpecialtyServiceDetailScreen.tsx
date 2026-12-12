import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { bookingRequirements, suppliedFeeLabel } from "./specialty-service-detail.logic";
import { getSpecialtyServiceDetail, type SpecialtyServiceDetail } from "./specialty-service-detail.service";
import { styles } from "./specialty-service-detail.styles";

function param(value: string | string[] | undefined): string | undefined {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

export function SpecialtyServiceDetailScreen() {
  const params = useLocalSearchParams<{
    specialtyId?: string | string[];
    specialtyName?: string | string[];
    hospitalId?: string | string[];
    serviceId?: string | string[];
    serviceName?: string | string[];
  }>();
  const specialtyId = param(params.specialtyId);
  const specialtyName = param(params.specialtyName);
  const hospitalId = param(params.hospitalId);
  const serviceId = param(params.serviceId);
  const serviceName = param(params.serviceName);
  const [detail, setDetail] = useState<SpecialtyServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setDetail(null);
    getSpecialtyServiceDetail({ specialtyId, specialtyName, hospitalId, serviceId }, controller.signal)
      .then(setDetail)
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [specialtyId, specialtyName, hospitalId, serviceId, retry]);

  const heading = detail?.service?.name ?? detail?.specialty?.name ?? serviceName ?? specialtyName ?? "Specialty and service details";

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to previous screen" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Specialty and service</Text>
        </View>
        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading details and provider choices…</Text> : null}
        {error ? <><Text accessibilityRole="alert" style={styles.error}>Details could not be loaded. Check your connection and try again.</Text><Pressable accessibilityRole="button" onPress={() => setRetry((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry</Text></Pressable></> : null}
        {detail ? (
          <>
            <View style={styles.hero}>
              <Text accessibilityRole="header" style={styles.name}>{heading}</Text>
              <Text style={styles.demo}>DEMO DATA · synthetic provider listings</Text>
              {detail.serviceFacility ? <Text style={styles.note}>Service entry at {detail.serviceFacility.name} · {detail.serviceFacility.city}</Text> : null}
            </View>

            <Text accessibilityRole="header" style={styles.section}>About this specialty/service</Text>
            {detail.service?.description || detail.specialty?.description ? (
              <Text style={styles.body}>{detail.service?.description ?? detail.specialty?.description}</Text>
            ) : <Text style={styles.note}>A description was not supplied by the current API.</Text>}
            <Text style={styles.note}>This information is for navigation only. It does not provide a diagnosis or prescription.</Text>
            {detail.service ? <Text style={styles.disclosure}>This facility service entry is demo data and is not verified or bookable.</Text> : null}

            <Text accessibilityRole="header" style={styles.section}>Consultation details</Text>
            <Text style={styles.body}>Consultation type: not confirmed by the current source.</Text>
            <Text style={styles.body}>Duration: not supplied.</Text>
            <Text style={styles.body}>{suppliedFeeLabel(null, false)}</Text>

            <Text accessibilityRole="header" style={styles.section}>Booking requirements</Text>
            {bookingRequirements().map((item) => <Text key={item} style={styles.body}>• {item}</Text>)}

            <Text accessibilityRole="header" style={styles.section}>Provider choices</Text>
            {detail.doctors.length ? detail.doctors.map((doctor) => (
              <Pressable key={doctor.id} accessibilityRole="button" accessibilityLabel={`View profile for ${doctor.name}`} onPress={() => router.push({ pathname: "/doctor-profile/[doctorId]", params: { doctorId: doctor.id } })} style={styles.choice}>
                <Text style={styles.choiceName}>{doctor.name}</Text>
                <Text style={styles.body}>{doctor.specialty?.name ?? "Specialty not supplied"} · {doctor.hospital.name}, {doctor.hospital.city}</Text>
                <Text style={styles.choiceAction}>View provider profile and scheduling options</Text>
              </Pressable>
            )) : <Text style={styles.note}>No provider choices are linked to this specialty in the current API.</Text>}

            {detail.facilities.length ? (
              <>
                <Text accessibilityRole="header" style={styles.section}>Facilities listing this specialty</Text>
                {detail.facilities.map((facility) => (
                  <Pressable key={facility.id} accessibilityRole="button" accessibilityLabel={`View details for ${facility.name}`} onPress={() => router.push({ pathname: "/hospital-clinic-details/[hospitalId]", params: { hospitalId: facility.id } })} style={styles.choice}>
                    <Text style={styles.choiceName}>{facility.name}</Text>
                    <Text style={styles.body}>{facility.address} · {facility.city}</Text>
                  </Pressable>
                ))}
              </>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
