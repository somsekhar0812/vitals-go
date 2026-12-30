import { useCallback, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Action, Body, Card, Message, Note, Page, Section } from "@/components/Page";
import { colors } from "@/theme/colors";
import { authenticatedApi } from "@/utils/authenticated-api";
import { pushMessage, registerForPush, type PushState } from "@/utils/push";
import { useAction, useLoad } from "@/utils/use-request";
import { notificationTarget, preferenceRows, type NotificationItem, type Preferences } from "./notifications.logic";

export function NotificationsScreen() {
  const { data, error: loadError, reload } = useLoad(async (signal) => {
    const api = await authenticatedApi(signal);
    const [page, preferences] = await Promise.all([api.notifications.list<NotificationItem>({ limit: 50 }), api.notifications.preferences<Preferences>()]);
    if (page.items.some((item) => !item.readAt)) await api.notifications.markAllRead().catch(() => undefined);
    return { items: page.items, preferences };
  });
  const { busy, error, run } = useAction();
  const [push, setPush] = useState<PushState | null>(null);
  useFocusEffect(useCallback(() => { void registerForPush(false).then(setPush); }, []));
  const change = (values: Partial<Preferences>) => run(async () => { await (await authenticatedApi()).notifications.updatePreferences(values); reload(); });

  return <Page title="Notifications" intro="Updates about your appointments and support requests.">
    <Message error={error ?? loadError} />
    {loadError ? <Action label="Try again" kind="secondary" onPress={reload} /> : null}
    <Section>This phone</Section>
    <Card><Body>{push ? pushMessage[push] : "Checking…"}</Body></Card>
    {push === "not-asked" ? <Action label="Turn on phone notifications" onPress={() => void registerForPush(true).then(setPush)} /> : null}
    <Note>Phone notifications never show a hospital, doctor or time. Open VitalsGo to see the details.</Note>
    {data ? <>
      <Section>What we send</Section>
      {preferenceRows.map(({ key, title, description }) => <View key={key} style={styles.row}>
        <View style={styles.copy}><Text style={styles.title}>{title}</Text><Text style={styles.description}>{description}</Text></View>
        <Switch accessibilityLabel={title} disabled={busy} value={data.preferences[key]} onValueChange={(on) => void change({ [key]: on })} trackColor={{ true: colors.secondary }} />
      </View>)}
      <Section>Recent</Section>
      {data.items.length === 0 ? <Note>No notifications yet.</Note> : null}
      {data.items.map((item) => {
        const target = notificationTarget(item.type);
        return <Card key={item.id} tone={item.readAt ? "plain" : "tint"}><Body strong>{item.title}</Body><Body>{item.body}</Body><Note>{new Date(item.createdAt).toLocaleString()}</Note>{target ? <Action label={target.label} kind="secondary" onPress={() => router.push(target.route)} /> : null}</Card>;
      })}
    </> : !loadError ? <Note>Loading…</Note> : null}
  </Page>;
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  copy: { flex: 1, paddingVertical: 10 },
  title: { color: colors.text, fontSize: 15, fontWeight: "600" },
  description: { marginTop: 3, color: colors.muted, fontSize: 13, lineHeight: 18 },
});
