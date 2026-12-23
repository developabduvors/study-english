"use client";

import { useState, type ReactNode } from "react";
import { GraduationCap } from "lucide-react";
import { AiError, ai, useAiStatus } from "@/lib/ai/client";
import type { GrammarExplanation } from "@/lib/ai/schemas";
import { useStored, writeStored } from "@/lib/storage";

const CACHE_KEY = "ep.explain.v1";
const EMPTY_CACHE: Record<string, GrammarExplanation> = {};
/** Keeps localStorage small: only the most recent explanations are kept. */
const MAX_CACHED = 200;

export interface RuleCard {
  title: string;
  formula: string;
  ruleUz: string;
}

interface GrammarExplainProps {
  /** Stable question id, used as the cache key together with the pick. */
  id: string;
  sentence: string;
  options: string[];
  answer: string;
  /** The learner's choice; equal to `answer` when they were right. */
  picked: string;
  hintUz?: string;
  /** Topic or Murphy unit title sent to the AI. */
  topic?: string;
  /** The app's own rule for the topic, shown at once after a wrong answer. */
  rule?: RuleCard;
}

function remember(key: string, value: GrammarExplanation): void {
  writeStored<Record<string, GrammarExplanation>>(CACHE_KEY, EMPTY_CACHE, (prev) => {
    const entries = Object.entries(prev).filter(([k]) => k !== key);
    return Object.fromEntries([...entries, [key, value]].slice(-MAX_CACHED));
  });
}

function Explanation({ data, answer, picked }: { data: GrammarExplanation; answer: string; picked: string }): ReactNode {
  const wrong = picked !== answer;
  return (
    <div className="space-y-3 rounded-box border border-primary/30 bg-primary/5 p-4 text-sm">
      <div>
        <p className="font-bold">📘 Qoida</p>
        <p>{data.ruleUz}</p>
        <p className="mt-1 w-fit rounded-lg bg-base-100 px-2 py-1 font-mono font-semibold text-primary">{data.formula}</p>
      </div>
      <p>
        <b className="text-success">✓ Nega “{answer}”:</b> {data.whyCorrectUz}
      </p>
      {wrong && data.whyWrongUz ? (
        <p>
          <b className="text-error">✗ Nega “{picked}” emas:</b> {data.whyWrongUz}
        </p>
      ) : null}
      <div>
        <p className="font-bold">Misollar</p>
        <ul className="mt-1 space-y-1">
          {data.examples.map((e) => (
            <li key={e.en}>
              <span className="font-medium">{e.en}</span> <span className="text-base-content/60">— {e.uz}</span>
            </li>
          ))}
        </ul>
      </div>
      <p>
        <b>⚠️ Koʻp uchraydigan xato:</b> {data.mistakeUz}
      </p>
      <p>
        <b>🧠 Eslab qolish:</b> {data.tipUz}
      </p>
    </div>
  );
}

/** Rule card + on-demand AI explanation shown under an answered grammar question. */
export function GrammarExplain({ id, sentence, options, answer, picked, hintUz, topic, rule }: GrammarExplainProps): ReactNode {
  const status = useAiStatus();
  const [cache] = useStored(CACHE_KEY, EMPTY_CACHE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const wrong = picked !== answer;
  const key = `${id}|${picked}`;
  const cached = cache[key];

  async function explain(): Promise<void> {
    setBusy(true);
    setError("");
    try {
      const data = await ai.explainGrammar({ sentence, options, answer, picked: wrong ? picked : undefined, hintUz, topic });
      remember(key, data);
    } catch (err) {
      setError(err instanceof AiError ? err.message : "AI xatosi. Qayta urin.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {wrong && rule ? (
        <div className="rounded-box bg-base-200 p-3 text-sm">
          <p className="font-semibold">📘 {rule.title}</p>
          <p className="font-mono text-xs text-primary">{rule.formula}</p>
          <p className="mt-1">{rule.ruleUz}</p>
        </div>
      ) : null}
      {cached ? (
        <Explanation data={cached} answer={answer} picked={picked} />
      ) : status?.provider ? (
        <div className="flex flex-col gap-1">
          <button type="button" className="btn btn-outline btn-secondary btn-sm w-fit gap-2" onClick={explain} disabled={busy}>
            {busy ? <span className="loading loading-spinner loading-xs" /> : <GraduationCap className="size-4" />}
            {busy ? "Ustoz tushuntirmoqda…" : wrong ? "Nega xato? Batafsil tushuntir" : "Qoidani batafsil tushuntir"}
          </button>
          {error ? <span className="text-xs text-error">{error}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
