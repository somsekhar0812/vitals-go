import { useCallback, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "@/utils/secure-storage";
import { dateLabel } from "@/screens/doctor-profile/doctor-profile.logic";
import { bookingCategory, bookingTabLabel, createDemoBookings, mergeBookings, type BookingCategory, type BookingItem } from "./my-bookings.logic";
import { bookingsErrorMessage, bookingsPageSize, loadBookings } from "./my-bookings.service";
import { styles } from "./my-bookings.styles";

const categories: BookingCategory[] = ["upcoming", "completed", "cancelled", "pending"];

function todayInIndia(): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function MyBookingsScreen() {
  const [items, setItems] = useState<BookingItem[]>([]);
  const [selected, setSelected] = useState<BookingCategory>("upcoming");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reload, setReload] = useState(0);
  const [guest, setGuest] = useState(false);
  const today = useMemo(todayInIndia, []);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError(null);
      setMoreError(null);
      try {
        const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
        if (!token) {
          if (!controller.signal.aborted) {
            setGuest(true);
            setItems([]);
            setPage(1);
            setTotalPages(1);
          }
          return;
        }
        setGuest(false);
        const result = await loadBookings(1, controller.signal);
        if (!controller.signal.aborted) {
          setItems(result.items);
          setPage(1);
          setTotalPages(result.totalPages ?? (result.items.length < bookingsPageSize ? 1 : 2));
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(bookingsErrorMessage(cause));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [reload]));

  const categorized = useMemo(() => items.map((item) => ({ item, category: bookingCategory(item, today) })), [items, today]);
  const visible = categorized.filter((entry) => entry.category === selected).map(({ item }) => item);
  const demoItems = useMemo(() => guest && __DEV__ ? createDemoBookings(today) : [], [guest, today]);
  const visibleDemo = demoItems.filter((item) => bookingCategory(item, today) === selected);
  const hasMore = page < totalPages;

  const refresh = () => {
    setReload((count) => count + 1);
  };

  const loadMore = async () => {
    if (loadingMore || loading || !hasMore) return;
    setLoadingMore(true);
    setMoreError(null);
    const controller = new AbortController();
    try {
      const nextPage = page + 1;
      const result = await loadBookings(nextPage, controller.signal);
      setItems((current) => mergeBookings(current, result.items));
      setPage(nextPage);
      setTotalPages(result.totalPages ?? (result.items.length < bookingsPageSize ? nextPage : nextPage + 1));
    } catch (cause) {
      setMoreError(bookingsErrorMessage(cause));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>My bookings</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Refresh bookings" accessibilityState={{ disabled: loading }} disabled={loading} onPress={refresh} style={styles.refresh}><Text style={styles.refreshText}>{loading ? "Refreshing…" : "Refresh"}</Text></Pressable>
        </View>
        <Text style={styles.intro}>Review appointment requests and confirmed visits returned for your account.</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityLabel="Filter bookings">
          {categories.map((category) => <Pressable key={category} accessibilityRole="tab" accessibilityLabel={`${bookingTabLabel(category)} bookings`} accessibilityState={{ selected: selected === category }} onPress={() => setSelected(category)} style={[styles.tab, selected === category && styles.tabSelected]}><Text style={[styles.tabText, selected === category && styles.tabTextSelected]}>{bookingTabLabel(category)}</Text></Pressable>)}
        </ScrollView>

        {demoItems.length > 0 ? <Text style={styles.demoNotice}>Sample appointments · Demo only, not real or confirmed bookings.</Text> : null}

        {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading your bookings…</Text> : null}
        {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><View style={styles.actions}><Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={styles.secondaryAction}><Text style={styles.link}>Sign in again</Text></Pressable><Pressable accessibilityRole="button" onPress={refresh} style={styles.secondaryAction}><Text style={styles.link}>Retry</Text></Pressable></View></> : null}

        {!loading && !error && visible.length + visibleDemo.length === 0 ? <View style={styles.empty}>
          <Text accessibilityRole="header" style={styles.emptyTitle}>{items.length === 0 ? "No bookings yet" : `No ${selected} bookings`}</Text>
          <Text style={styles.emptyText}>{items.length === 0 ? guest ? "Sign in to see your booking history, or find care to get started." : "Your appointment requests and confirmed visits will appear here when returned by the booking service." : `There are no ${selected} bookings in the records currently loaded.`}</Text>
          {items.length === 0 ? <View style={styles.actions}>
            {guest ? <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={styles.secondaryAction}><Text style={styles.link}>Sign in</Text></Pressable> : null}
            <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/find-care")} style={styles.emptyAction}><Text style={styles.emptyActionText}>Find care</Text></Pressable>
          </View> : null}
          {items.length > 0 && hasMore ? <Pressable accessibilityRole="button" onPress={() => void loadMore()} style={styles.emptyAction}><Text style={styles.emptyActionText}>Load more records</Text></Pressable> : null}
        </View> : null}

        {!loading && !error ? visible.map((booking) => (
          <Pressable key={booking.id} accessibilityRole="button" accessibilityLabel={`View appointment details for ${booking.doctorName} at ${booking.hospital.name}`} onPress={() => router.push({ pathname: "/appointment-detail/[appointmentId]", params: { appointmentId: booking.id } })} style={styles.card}>
            <Text style={styles.doctor}>{booking.doctorName}</Text>
            <Text style={styles.meta}>{booking.hospital.name} · {booking.hospital.city}</Text>
            <Text style={styles.meta}>{dateLabel(booking.date)} · {booking.startTime}–{booking.endTime} · {booking.timezone}</Text>
            <Text style={styles.reference}>{booking.source === "synthetic-demo" ? "Demo request" : "Reference"}: {booking.reference}</Text>
            <Text style={[styles.badge, booking.source === "synthetic-demo" && styles.badgeDemo]}>{booking.source === "synthetic-demo" ? `Demo · ${booking.status} · not confirmed` : `${booking.status} · ${booking.confirmationStatus}`}</Text>
          </Pressable>
        )) : null}

        {!loading && !error ? visibleDemo.map((booking) => (
          <View key={booking.id} style={styles.card}>
            <Text style={styles.doctor}>{booking.doctorName}</Text>
            <Text style={styles.meta}>{booking.hospital.name} · {booking.hospital.city}</Text>
            <Text style={styles.meta}>{dateLabel(booking.date)} · {booking.startTime}–{booking.endTime} · {booking.timezone}</Text>
            <Text style={styles.reference}>Sample reference: {booking.reference}</Text>
            <Text style={[styles.badge, styles.badgeDemo]}>Demo sample · {booking.demoCategory} · not a real booking</Text>
          </View>
        )) : null}

        {moreError ? <><Text accessibilityRole="alert" style={styles.error}>{moreError}</Text><Pressable accessibilityRole="button" onPress={() => void loadMore()} style={styles.retry}><Text style={styles.link}>Retry loading more</Text></Pressable></> : null}
        {hasMore && !loading && !error ? <Pressable accessibilityRole="button" accessibilityState={{ disabled: loadingMore }} disabled={loadingMore} onPress={() => void loadMore()} style={styles.more}><Text style={styles.moreText}>{loadingMore ? "Loading…" : "Load more bookings"}</Text></Pressable> : null}
        {!guest ? <Text style={styles.note}>Booking statuses come from the appointment API. Demo requests are labelled and are not treated as confirmed.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
