"use client";

import { useState, type ReactNode } from "react";
import { AiError, ai, useAiStatus } from "@/lib/ai/client";
import type { WritingFeedback } from "@/lib/ai/schemas";
import { AiFeedbackCard } from "../AiFeedbackCard";

interface WarriorFeedbackProps {
  /** Task description sent to the examiner (max 600 chars, see feedbackRequestSchema). */
  task: string;
  text: string;
  structures: string[];
  /** Disables the button until the learner has written enough. */
  ready: boolean;
  /** Called once with the AI score so the caller can record progress. */
  onResult?: (feedback: WritingFeedback) => void;
}

/** "AI tekshirsin" button + feedback card shared by the teacher's Task 2 trainers. */
export function WarriorFeedback({ task, text, structures, ready, onResult }: WarriorFeedbackProps): ReactNode {
  const status = useAiStatus();
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [checkedText, setCheckedText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check(): Promise<void> {
    setBusy(true);
    setError("");
    try {
      const result = await ai.writingFeedback(task, text, structures);
      setFeedback(result);
      setCheckedText(text);
      onResult?.(result);
    } catch (err) {
      setError(err instanceof AiError ? err.message : "AI xatosi. Qayta urin.");
    } finally {
      setBusy(false);
    }
  }

  if (status && !status.provider) {
    return (
      <p className="rounded-xl bg-base-200 p-3 text-sm text-base-content/70">
        AI ulanmagan. Checklist boʻyicha oʻzing tekshir va namunaga solishtir. AI uchun serverda GEMINI_API_KEY yoki GROQ_API_KEY kerak.
      </p>
    );
  }

  const stale = feedback !== null && checkedText !== text;

  return (
    <div className="space-y-3">
      {!feedback || stale ? (
        <div className="flex flex-col gap-1">
          <button type="button" className="btn btn-secondary w-fit gap-2" onClick={check} disabled={!ready || busy || !status}>
            {busy ? <span className="loading loading-spinner loading-sm" /> : "✨"} {stale ? "Tuzatganimni qayta tekshirsin" : "AI ustoz tekshirsin"}
          </button>
          {error ? <span className="text-sm text-error">{error}</span> : null}
        </div>
      ) : null}
      {feedback ? (
        <AiFeedbackCard score={feedback.score} summaryUz={feedback.summaryUz} errors={feedback.errors}>
          {feedback.strengthsUz.length > 0 ? (
            <p className="text-sm">
              <b>Yaxshi tomonlar:</b> {feedback.strengthsUz.join(" · ")}
            </p>
          ) : null}
          <p className="text-sm">
            <b>Shablon boʻyicha:</b> {feedback.taskUz}
          </p>
          <p className="rounded-xl bg-secondary/10 p-3 text-sm">
            <b>Keyingi qadam:</b> {feedback.nextStepUz}
          </p>
          <p className="text-xs text-base-content/60">Xatolarni tuzatib, qayta tekshirtir — shunda esda qoladi.</p>
        </AiFeedbackCard>
      ) : null}
    </div>
  );
}
