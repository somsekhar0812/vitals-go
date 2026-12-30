import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Choices } from "@/components/Choices";
import { Action, Body, Card, Input, Message, Note, Page } from "@/components/Page";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction, useLoad } from "@/utils/use-request";

type MyReview = { id: string; appointmentId: string | null; rating: number; comment: string | null; status: string };
const stars = [1, 2, 3, 4, 5].map((value) => ({ value, label: `${value} ★` }));

export function ReviewVisitScreen() {
  const { appointmentId, hospital } = useLocalSearchParams<{ appointmentId: string; hospital?: string }>();
  const { data: earlier, error: loadError, reload } = useLoad(async (signal) =>
    (await (await authenticatedApi(signal)).reviews.mine<{ items: MyReview[] }>()).items.filter((item) => item.appointmentId === appointmentId));
  const { busy, error, run } = useAction();
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const send = () => run(async () => { await (await authenticatedApi()).reviews.create({ appointmentId, rating, comment }); reload(); });
  const remove = (id: string) => run(async () => { await (await authenticatedApi()).reviews.remove(id); setRating(null); setComment(""); reload(); });
  const saved = earlier?.[0];
  return <Page title="Review your visit" intro={hospital ? `Your visit to ${hospital}` : undefined}>
    <Message error={error ?? loadError} />
    {!earlier && !loadError ? <Note>Loading…</Note> : null}
    {saved ? <>
      <Card><Body strong>{`${saved.rating} of 5 stars`}</Body>{saved.comment ? <Body>{saved.comment}</Body> : null}<Note>{saved.status === "published" ? "Shown to other travelers, without your name." : saved.status === "rejected" ? "VitalsGo did not publish this review." : "Thank you. VitalsGo will check it before others see it."}</Note></Card>
      <Action label="Delete my review" kind="danger" disabled={busy} onPress={() => void remove(saved.id)} />
    </> : earlier ? <>
      <Choices label="Your rating" options={stars} value={rating} onChange={setRating} disabled={busy} />
      <Input label="Your comment (optional)" multiline maxLength={1000} value={comment} onChangeText={setComment} placeholder="What went well, and what could be better?" />
      <Note>Shown without your name. Please leave out names and health details.</Note>
      <Action label={busy ? "Sending…" : "Send review"} disabled={busy || rating === null} onPress={() => void send()} />
    </> : null}
    <Action label="Back to My Journey" kind="secondary" onPress={() => router.replace("/(tabs)/bookings")} />
  </Page>;
}
