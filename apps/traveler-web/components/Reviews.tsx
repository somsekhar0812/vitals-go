import { useEffect, useState, type FormEvent } from "react";
import { errorText, type Api } from "@/lib/format";
import { Button, StatusNote, type FormStatus } from "./ui";

interface PublicReviews { items: { id: string; rating: number; comment: string | null }[]; total: number; average: number | null }
export interface MyReview { id: string; appointmentId: string | null; rating: number; comment: string | null; status: string }

const stars = (rating: number) => <span className="stars" role="img" aria-label={`${rating} of 5 stars`}>{"★".repeat(rating)}{"☆".repeat(5 - rating)}</span>;

export function HospitalReviews({ api, hospitalId, isSample }: { api: Api; hospitalId: string; isSample: boolean }) {
  const [reviews, setReviews] = useState<PublicReviews | null>(null);
  useEffect(() => {
    let current = true;
    setReviews(null);
    api.hospitals.reviews<PublicReviews>(hospitalId).then(next => { if (current) setReviews(next); }).catch(() => undefined);
    return () => { current = false; };
  }, [api, hospitalId]);
  if (!reviews) return null;
  return <><div className="section-heading"><h2>Reviews</h2>{reviews.average !== null && <span>★ {reviews.average} from {reviews.total}</span>}</div>
    {reviews.total === 0 ? <p className="muted">No reviews yet.</p> : reviews.items.map(review => <article className="review" key={review.id}>{stars(review.rating)}{review.comment && <p>{review.comment}</p>}</article>)}
    {reviews.total > 0 && <p className="fine-print">{isSample ? "Sample hospital: these are test reviews. " : "Only from people whose visit the hospital marked as completed. "}VitalsGo checks reviews before showing them.</p>}
  </>;
}

export function WriteReview({ api, appointmentId, hospitalName, onDone }: { api: Api; appointmentId: string; hospitalName: string; onDone: () => void }) {
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setStatus("loading");
    try {
      await api.reviews.create({ appointmentId, rating: Number(values.get("rating")), comment: String(values.get("comment") ?? "") });
      setStatus("success");
    } catch (reason) {
      setError(errorText(reason, "Your review could not be sent. Please try again."));
      setStatus("error");
    }
  };
  if (status === "success") return <div className="stack-form"><StatusNote status={status} success="Thank you. VitalsGo will check your review before others see it." /><Button onClick={onDone}>Back to My Journey</Button></div>;
  return <form className="stack-form" onSubmit={submit}>
    <fieldset className="rating-field"><legend>Your visit to {hospitalName}</legend>{[1, 2, 3, 4, 5].map(n => <label key={n}><input type="radio" name="rating" value={n} required /><span aria-label={`${n} star${n === 1 ? "" : "s"}`}>{n} ★</span></label>)}</fieldset>
    <label className="field"><span>Your comment (optional)</span><textarea name="comment" rows={5} maxLength={1000} placeholder="What went well, and what could be better?" /></label>
    <p className="fine-print">Shown without your name. Please leave out names and health details.</p>
    <StatusNote status={status} success="" error={error} />
    <Button type="submit" disabled={status === "loading"}>Send review</Button>
  </form>;
}
