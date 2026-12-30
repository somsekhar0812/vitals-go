import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Action, Body, Card, Input, Message, Note, Page } from "@/components/Page";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction, useLoad } from "@/utils/use-request";
import { ticketStatus } from "@/screens/help-and-account-controls/help-account.logic";

type Thread = { id: string; subject: string; status: string; messages: { body: string; createdAt: string; isStaffReply: boolean }[] };

export function SupportRequestScreen() {
  const { ticketId } = useLocalSearchParams<{ ticketId: string }>();
  const { data: thread, error: loadError, reload } = useLoad(async (signal) => (await authenticatedApi(signal)).supportTickets.get<Thread>(ticketId));
  const { busy, error, run } = useAction();
  const [message, setMessage] = useState("");
  const send = () => run(async () => { await (await authenticatedApi()).supportTickets.reply(ticketId, message.trim()); setMessage(""); reload(); });
  return <Page title={thread?.subject ?? "Support request"} intro={thread ? ticketStatus(thread.status) : undefined}>
    <Message error={loadError} />
    {!thread && !loadError ? <Note>Loading the conversation…</Note> : null}
    {thread?.messages.map((item, index) => <Card key={index} tone={item.isStaffReply ? "teal" : "tint"}><Note>{`${item.isStaffReply ? "VitalsGo support" : "You"} · ${new Date(item.createdAt).toLocaleString()}`}</Note><Body>{item.body}</Body></Card>)}
    {thread?.status === "CLOSED" ? <Note>This request is closed. Send a new one if you still need help.</Note> : thread ? <>
      <Input label="Your reply" multiline maxLength={5000} value={message} onChangeText={setMessage} placeholder="Please leave out passwords and medical details." />
      <Message error={error} />
      <Action label={busy ? "Sending…" : "Send reply"} disabled={busy || !message.trim()} onPress={() => void send()} />
    </> : null}
    <Action label="Check for new replies" kind="secondary" onPress={reload} />
  </Page>;
}
