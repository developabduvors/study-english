"use client";

import { useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { AiError, useAiStatus } from "@/lib/ai/client";

interface AiButtonProps {
  label: string;
  /** Runs the AI call; resolve with a short success message. */
  onRun: () => Promise<string>;
  className?: string;
}

/** Button for AI actions with loading/error states and a hint when AI isn't configured. */
export function AiButton({ label, onRun, className = "" }: AiButtonProps): ReactNode {
  const status = useAiStatus();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const disabled = !status?.provider || busy;

  async function run(): Promise<void> {
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ ok: true, text: await onRun() });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof AiError ? error.message : "Kutilmagan xato. Qayta urin." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div
        className={status && !status.provider ? "tooltip tooltip-bottom" : ""}
        data-tip={status && !status.provider ? ".env.local ga GEMINI_API_KEY yoki GROQ_API_KEY qoʻy" : undefined}
      >
        <button type="button" className="btn btn-secondary btn-sm gap-2" disabled={disabled} onClick={run}>
          {busy ? <span className="loading loading-spinner loading-xs" /> : <Sparkles className="size-4" />}
          {busy ? "AI yozmoqda…" : label}
        </button>
      </div>
      {message ? <span className={`text-xs ${message.ok ? "text-success" : "text-error"}`}>{message.text}</span> : null}
    </div>
  );
}
