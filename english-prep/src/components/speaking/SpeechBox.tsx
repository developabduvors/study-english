"use client";

import { useState, type ReactNode } from "react";
import { useRecognizer } from "@/lib/hooks";

interface SpeechBoxProps {
  onDone: (text: string) => void;
  disabled?: boolean;
  submitLabel?: string;
}

/**
 * Records speech and hands the transcript to the parent.
 * Falls back to typing when the browser has no speech recognition.
 */
export function SpeechBox({ onDone, disabled = false, submitLabel = "Tekshirish" }: SpeechBoxProps): ReactNode {
  const recognizer = useRecognizer();
  const [typed, setTyped] = useState("");

  if (!recognizer.supported) {
    return (
      <div className="space-y-2">
        <div className="alert alert-warning alert-soft text-xs">
          Bu brauzer mikrofonni matnga aylantira olmaydi (Chrome/Edge kerak). Hozircha gapni ovoz chiqarib ayt, keyin yoz.
        </div>
        <textarea className="textarea textarea-bordered w-full" rows={3} value={typed} disabled={disabled} onChange={(e) => setTyped(e.target.value)} />
        <button type="button" className="btn btn-primary btn-sm" disabled={disabled || typed.trim() === ""} onClick={() => onDone(typed)}>
          {submitLabel}
        </button>
      </div>
    );
  }

  const transcript = `${recognizer.text} ${recognizer.interim}`.trim();

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {!recognizer.listening ? (
          <button type="button" className="btn btn-error" disabled={disabled} onClick={recognizer.start}>
            🎙 {recognizer.text ? "Qayta gapirish" : "Gapirishni boshlash"}
          </button>
        ) : (
          <button type="button" className="btn btn-neutral" onClick={recognizer.stop}>
            ⏹ Toʻxtatish
          </button>
        )}
        {recognizer.listening ? <span className="loading loading-bars loading-md text-error" aria-label="Eshitilmoqda" /> : null}
        {!recognizer.listening && recognizer.text ? (
          <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => onDone(recognizer.text)}>
            {submitLabel}
          </button>
        ) : null}
      </div>
      <div className="min-h-14 rounded-box bg-base-200 p-3 text-lg">
        {transcript || <span className="text-base-content/40">Gapirganing shu yerda matn boʻlib chiqadi…</span>}
      </div>
      {recognizer.error ? <div className="alert alert-error alert-soft text-sm">{recognizer.error}</div> : null}
    </div>
  );
}
