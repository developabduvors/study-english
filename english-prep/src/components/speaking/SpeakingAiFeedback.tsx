"use client";

import { useState, type ReactNode } from "react";
import { Volume2 } from "lucide-react";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import type { SpeakingFeedback } from "@/lib/ai/schemas";
import { speakLines } from "@/lib/speech";
import { AiFeedbackCard } from "../AiFeedbackCard";

const MIN_WORDS_FOR_FEEDBACK = 5;

/** Sends a speaking transcript to the AI examiner and shows the result. */
export function SpeakingAiFeedback({ task, transcript }: { task: string; transcript: string }): ReactNode {
  const status = useAiStatus();
  const [feedback, setFeedback] = useState<SpeakingFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showBetter, setShowBetter] = useState(false);

  if (!status?.provider || transcript.trim().split(/\s+/).length < MIN_WORDS_FOR_FEEDBACK) return null;

  async function run(): Promise<void> {
    setLoading(true);
    setError("");
    try {
      setFeedback(await ai.speakingFeedback(task, transcript));
    } catch (e) {
      setError(e instanceof AiError ? e.message : "AI xatosi");
    } finally {
      setLoading(false);
    }
  }

  if (!feedback) {
    return (
      <div className="flex flex-col gap-1">
        <button type="button" className="btn btn-secondary w-fit gap-2" onClick={run} disabled={loading}>
          {loading ? <span className="loading loading-spinner loading-sm" /> : "✨"} AI imtihonchi baholasin
        </button>
        {error ? <span className="text-sm text-error">{error}</span> : null}
      </div>
    );
  }

  return (
    <AiFeedbackCard score={feedback.score} summaryUz={feedback.summaryUz} errors={feedback.errors}>
      <p className="rounded-xl bg-secondary/10 p-3 text-sm">💡 {feedback.tipUz}</p>
      {showBetter ? (
        <div className="rounded-xl border border-base-300 p-3">
          <div className="mb-1 flex items-center justify-between">
            <b className="text-sm">Yaxshilangan variant — ovoz chiqarib 3 marta oʻqi:</b>
            <button type="button" className="btn btn-ghost btn-xs gap-1" onClick={() => speakLines([{ text: feedback.betterVersion }], { rate: 0.9 })}>
              <Volume2 className="size-3.5" /> Eshitish
            </button>
          </div>
          <p className="text-sm leading-relaxed">{feedback.betterVersion}</p>
        </div>
      ) : (
        <button type="button" className="btn btn-outline btn-sm w-fit" onClick={() => setShowBetter(true)}>
          Yaxshilangan variantni koʻrish
        </button>
      )}
    </AiFeedbackCard>
  );
}
