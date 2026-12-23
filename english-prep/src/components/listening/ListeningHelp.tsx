"use client";

import { useState, type ReactNode } from "react";
import { Bot, Volume2 } from "lucide-react";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import type { ListeningHelp as Help } from "@/lib/ai/schemas";
import { speakLines, type SpokenLine } from "@/lib/speech";

const SLOW_RATE = 0.75;
const STOP_WORDS = new Set(["______", "about", "from", "your", "with", "what", "this", "that", "which", "letter", "letters", "labelling"]);

/** Without AI: find the first line that mentions the question's key words. */
function offlineHelp(lines: readonly SpokenLine[], question: string, correct: string): Help {
  const keywords = question
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  const found = lines.findIndex((l) => keywords.some((k) => l.text.toLowerCase().includes(k)));
  const start = found >= 0 ? found : 0;
  const indexes = [start, start + 1].filter((i) => i < lines.length);
  return {
    lineIndexes: indexes,
    hintUz: `Shu qismni sekin qayta eshit — “${question.replace("______", "…")}” haqida gapirilgan joy. Raqam boʻlsa soʻz bilan aytiladi, ism boʻlsa harflab.`,
    explanationUz: `Toʻgʻri javob: ${correct}. Skriptdagi shu gaplarni oʻqib, nega shunday ekanini top.`,
  };
}

interface ListeningHelpProps {
  lines: readonly SpokenLine[];
  question: string;
  correct: string;
  answer: string;
}

/** Agent help for one missed listening answer: hint → replay that exact part → explanation. */
export function ListeningHelp({ lines, question, correct, answer }: ListeningHelpProps): ReactNode {
  const status = useAiStatus();
  const [help, setHelp] = useState<Help | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [explained, setExplained] = useState(false);

  async function ask(): Promise<void> {
    setLoading(true);
    setError("");
    try {
      setHelp(
        status?.provider
          ? await ai.listeningHelp(
              lines.map((l) => ({ speaker: l.speaker, text: l.text })),
              question,
              correct,
              answer,
            )
          : offlineHelp(lines, question, correct),
      );
    } catch (e) {
      // AI failed: still help with the local heuristic.
      setHelp(offlineHelp(lines, question, correct));
      setError(e instanceof AiError ? e.message : "");
    } finally {
      setLoading(false);
    }
  }

  function playPart(rate: number): void {
    if (!help) return;
    speakLines(
      help.lineIndexes.map((i) => lines[i]),
      { rate },
    );
  }

  if (!help) {
    return (
      <button type="button" className="btn btn-ghost btn-xs gap-1 text-teal-700 dark:text-teal-300" onClick={() => void ask()} disabled={loading}>
        {loading ? <span className="loading loading-spinner loading-xs" /> : <Bot className="size-3.5" />}
        {loading ? "Agent tinglamoqda…" : "Yordam: qayerda adashdim?"}
      </button>
    );
  }

  return (
    <div className="mt-1 space-y-2 rounded-xl border border-teal-500/30 bg-teal-500/5 p-3 text-sm">
      <p className="flex items-start gap-2">
        <Bot className="mt-0.5 size-4 shrink-0 text-teal-600" />
        <span>{help.hintUz}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-xs btn-primary gap-1" onClick={() => playPart(SLOW_RATE)}>
          <Volume2 className="size-3.5" /> Shu joyni sekin eshit
        </button>
        <button type="button" className="btn btn-xs btn-outline gap-1" onClick={() => playPart(1)}>
          <Volume2 className="size-3.5" /> Normal tezlikda
        </button>
        {!explained ? (
          <button type="button" className="btn btn-xs btn-ghost" onClick={() => setExplained(true)}>
            Eshitdim — tushuntir
          </button>
        ) : null}
      </div>
      {explained ? (
        <div className="space-y-1 rounded-lg bg-base-100 p-2">
          <p>{help.explanationUz}</p>
          <p className="text-xs text-base-content/60">
            Skriptda:{" "}
            {help.lineIndexes.map((i) => (
              <span key={i} className="italic">
                “{lines[i]?.text}”{" "}
              </span>
            ))}
          </p>
        </div>
      ) : null}
      {error ? <p className="text-xs text-warning">AI ishlamadi ({error}) — oddiy yordam koʻrsatildi.</p> : null}
    </div>
  );
}
