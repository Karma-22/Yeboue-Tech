"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { TrackerCopy } from "./copy";

/** « Comment c'était ? » : une note, un mot, et le lien Google si la note est bonne. */
export function Review({
  copy,
  googleReviewUrl,
  sendReview,
}: {
  copy: TrackerCopy;
  googleReviewUrl: string;
  sendReview: (rating: number, comment: string) => Promise<{ ok: boolean; message: string }>;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewed, setReviewed] = useState<string | null>(null);
  const [busy, start] = useTransition();

  return (
    <div className="mt-6 animate-rise rounded-lg border border-line bg-surface-raised p-5">
      {reviewed ? (
        <div className="text-center">
          <p className="font-semibold">{reviewed}</p>
          {rating >= 4 && googleReviewUrl && (
            <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-semibold underline underline-offset-4">
              {copy.google}
            </a>
          )}
        </div>
      ) : (
        <>
          <p className="font-display text-lg font-bold">{copy.reviewTitle}</p>
          <div className="mt-3 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={copy.stars(value)}
                aria-pressed={rating === value}
                className="grid size-11 place-items-center rounded-md transition-transform active:scale-90"
              >
                <Star aria-hidden="true" className={cn("size-8", value <= rating ? "fill-warning text-warning" : "text-line-strong")} />
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value.slice(0, 500))}
            rows={2}
            placeholder={copy.reviewPlaceholder}
            className="mt-3 block w-full rounded-md border border-line-strong bg-surface-raised px-3.5 py-2.5 text-base placeholder:text-fg-subtle focus-visible:border-fg focus-visible:outline-hidden"
          />
          <button
            type="button"
            onClick={() =>
              start(async () => {
                setReviewed((await sendReview(rating, comment)).message);
              })
            }
            disabled={rating === 0 || busy}
            className="mt-3 h-12 w-full rounded-md bg-fg font-semibold text-surface disabled:opacity-40"
          >
            {copy.reviewSend}
          </button>
        </>
      )}
    </div>
  );
}
