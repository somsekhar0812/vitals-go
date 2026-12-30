import { useEffect, useState } from "react";
import { Linking, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { directionsUrl, formatOperatingHours, formatProfileUpdatedAt, safeEmailAddress, safePhoneNumber } from "./hospital-clinic-details.logic";
import { getHospitalClinicDetails, type HospitalClinicDetails } from "./hospital-clinic-details.service";
import { styles } from "./hospital-clinic-details.styles";

export function HospitalClinicDetailsScreen() {
  const { hospitalId } = useLocalSearchParams<{ hospitalId?: string | string[] }>();
  const id = Array.isArray(hospitalId) ? hospitalId[0] ?? "" : hospitalId ?? "";
  const [data, setData] = useState<HospitalClinicDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    getHospitalClinicDetails(id, controller.signal)
      .then(setData)
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, retryCount]);

  const hospital = data?.hospital;
  const phone = safePhoneNumber(hospital?.phone);
  const email = safeEmailAddress(hospital?.email);
  const hours = formatOperatingHours(hospital?.operatingHours);
  const updatedAt = formatProfileUpdatedAt(hospital?.updatedAt);

  const openExternal = async (url: string) => {
    setActionError(null);
    try {
      await Linking.openURL(url);
    } catch {
      setActionError("This action could not be opened on your device. You can use the address or phone number shown above.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to facilities" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹ Back</Text></Pressable>
          <Text accessibilityRole="header" style={styles.title}>Facility details</Text>
        </View>
        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading facility details…</Text> : null}
        {error ? (
          <View>
            <Text accessibilityRole="alert" style={styles.error}>Facility details could not be loaded. Check your connection and try again.</Text>
            <Pressable accessibilityRole="button" onPress={() => setRetryCount((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry</Text></Pressable>
          </View>
        ) : null}
        {hospital ? (
          <>
            <View style={styles.hero}>
              <Text accessibilityRole="header" style={styles.name}>{hospital.name}</Text>
              {!hospital.isDemo && hospital.verificationStatus === "VERIFIED" ? <Text style={styles.verified}>VitalsGo listing · Verified</Text> : null}
              {updatedAt ? <Text style={styles.note}>{updatedAt}</Text> : null}
            </View>

            <Text accessibilityRole="header" style={styles.section}>Address</Text>
            <Text style={styles.body}>{hospital.address} · {hospital.city}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Open directions to ${hospital.name}`} onPress={() => openExternal(directionsUrl(hospital.address, hospital.city))} style={styles.action}>
              <Text style={styles.actionText}>Directions</Text>
            </Pressable>

            <Text accessibilityRole="header" style={styles.section}>Contact</Text>
            {phone ? <Pressable accessibilityRole="button" accessibilityLabel={`Call ${hospital.name}`} onPress={() => openExternal(`tel:${phone}`)} style={styles.action}><Text style={styles.actionText}>Call {hospital.name}</Text></Pressable> : null}
            {email ? <Pressable accessibilityRole="button" accessibilityLabel={`Email ${hospital.name}`} onPress={() => {
              const [local, domain] = email.split("@");
              return openExternal(`mailto:${encodeURIComponent(local)}@${encodeURIComponent(domain)}`);
            }} style={styles.action}><Text style={styles.actionText}>Email {hospital.name}</Text></Pressable> : null}
            {!phone && !email ? <Text style={styles.note}>Contact details are not provided by this facility listing.</Text> : null}

            <Text accessibilityRole="header" style={styles.section}>Operating hours</Text>
            {hours.length ? hours.map((item) => <Text key={item} style={styles.body}>{item}</Text>) : <Text style={styles.note}>Hours are not provided. Open-now status is unavailable.</Text>}

            <Text accessibilityRole="header" style={styles.section}>Services</Text>
            {data.servicesNote ? <Text style={styles.disclosure}>{data.servicesNote}</Text> : null}
            {data.servicesUnavailable ? <Pressable accessibilityRole="button" onPress={() => setRetryCount((count) => count + 1)} style={styles.retry}><Text style={styles.link}>Retry loading services</Text></Pressable> : null}
            {data.services.length ? data.services.map((service) => (
              <Pressable key={service.id} accessibilityRole="button" accessibilityLabel={`View ${service.name} service details`} onPress={() => router.push({ pathname: "/specialty-service-detail", params: { specialtyId: service.specialtyId ?? undefined, specialtyName: service.name, hospitalId: hospital.id, serviceId: service.id, serviceName: service.name } })} style={styles.item}>
                <Text style={styles.itemTitle}>{service.name}</Text>
                {service.description ? <Text style={styles.body}>{service.description}</Text> : null}
                <Text style={styles.link}>View service details</Text>
              </Pressable>
            )) : <Text style={styles.note}>No service entries are available for this facility.</Text>}

            <Text accessibilityRole="header" style={styles.section}>Facilities and amenities</Text>
            {hospital.facilities.length ? hospital.facilities.map((item) => <Text key={item} style={styles.body}>• {item}</Text>) : <Text style={styles.note}>Facility amenities are not provided.</Text>}

            <Text accessibilityRole="header" style={styles.section}>Accessibility</Text>
            <Text style={styles.note}>Accessibility details are not separately provided by the facility API.</Text>
            {data.reviews ? <>
              <Text accessibilityRole="header" style={styles.section}>Reviews</Text>
              <Text style={styles.body}>{data.reviews.average === null ? "No reviews yet." : `★ ${data.reviews.average} from ${data.reviews.total} ${data.reviews.total === 1 ? "visit" : "visits"}`}</Text>
              {data.reviews.items.map((review) => <View key={review.id} style={styles.item}><Text style={styles.itemTitle}>{`${review.rating} of 5 stars`}</Text>{review.comment ? <Text style={styles.body}>{review.comment}</Text> : null}</View>)}
            </> : null}
            {actionError ? <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text> : null}
            <Text style={styles.source}>{hospital.isDemo ? "Sample hospital · not a real place" : "Checked by VitalsGo"}</Text>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
