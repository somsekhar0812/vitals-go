import { useCallback, useState } from "react";
import { Platform, Pressable, SafeAreaView, ScrollView, Switch, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Notifications from "expo-notifications";
import type { Page } from "@vitalsgo/contracts";
import { categoryPreferenceAvailability, deliverySummary, notificationCategories, notificationListError, type NotificationItem } from "./notifications.logic";
import { loadNotifications, notificationServiceStatus } from "./notifications.service";
import { styles } from "./notifications.styles";

type PermissionStatus = "loading" | "granted" | "denied" | "not-determined" | "unavailable";

export function NotificationsScreen() {
  const [page, setPage] = useState<Page<NotificationItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [permission, setPermission] = useState<PermissionStatus>("loading");

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setPage(null); setPermission("loading");
    loadNotifications(controller.signal)
      .then(setPage)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(notificationListError(notificationServiceStatus(cause))); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    if (Platform.OS === "ios" || Platform.OS === "android") {
      Notifications.getPermissionsAsync().then((result) => {
        if (!controller.signal.aborted) setPermission(result.granted ? "granted" : result.status === "undetermined" ? "not-determined" : "denied");
      }).catch(() => { if (!controller.signal.aborted) setPermission("unavailable"); });
    } else setPermission("unavailable");
    return () => controller.abort();
  }, [retry]));

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Notifications</Text>
    <Text style={styles.intro}>Booking updates and reminders appear here when returned by the notification service. Delivery is shown only when the server provides a delivery record.</Text>

    <Text accessibilityRole="header" style={styles.section}>Notification permission</Text>
    <Text accessibilityLiveRegion="polite" style={styles.status}>{permission === "loading" ? "Checking device permission…" : permission === "granted" ? "Device permission is allowed. This does not confirm that any notification was delivered." : permission === "denied" ? "Device permission is denied. You can change it in system settings." : permission === "not-determined" ? "Device permission has not been requested." : "Device permission status is unavailable on this platform."}</Text>

    <Text accessibilityRole="header" style={styles.section}>Category preferences</Text>
    <View style={styles.card}>{notificationCategories.map(({ key, title, description }) => <View key={key} style={styles.category}><View style={styles.categoryCopy}><Text style={styles.categoryTitle}>{title}</Text><Text style={styles.categoryDescription}>{description}</Text></View><Switch accessibilityLabel={`${title} preference unavailable`} disabled value={false} /></View>)}</View>
    <Text style={styles.notice}>{categoryPreferenceAvailability}</Text>

    <Text accessibilityRole="header" style={styles.section}>Recent notifications</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.status}>Loading notification records…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {page && page.items.length === 0 ? <Text style={styles.empty}>No notification records were returned by the server.</Text> : null}
    {page?.items.map((item) => <View key={item.id} style={styles.item}>
      <Text style={styles.itemType}>{item.type}</Text>
      <Text accessibilityRole="header" style={styles.itemTitle}>{item.title}</Text>
      <Text style={styles.itemBody}>{item.body}</Text>
      <Text style={styles.itemMeta}>{new Date(item.createdAt).toLocaleString()} · {item.readAt ? "Read" : "Unread"}</Text>
      <Text style={styles.itemMeta}>{deliverySummary(item.deliveries)}</Text>
    </View>)}

    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
