"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import { TRANSLATION_SETS } from "@/data/teacher-content";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import type { TranslationCheck } from "@/lib/ai/schemas";
import { addMistake, recordAnswer } from "@/lib/progress";
import { Feedback } from "../ui";

const MAX_TRIES = 2;

export function TranslationDrill(): ReactNode {
  const status = useAiStatus();
  const [setId, setSetId] = useState(TRANSLATION_SETS[0].id);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [tries, setTries] = useState(0);
  const [check, setCheck] = useState<TranslationCheck | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const set = TRANSLATION_SETS.find((s) => s.id === setId) ?? TRANSLATION_SETS[0];
  const sentence = set.sentences[index];
  const hasAi = Boolean(status?.provider);

  function reset(nextIndex: number): void {
    setIndex(nextIndex);
    setInput("");
    setTries(0);
    setCheck(null);
    setDone(false);
    setError("");
  }

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!input.trim() || busy || done) return;
    if (!hasAi) {
      setDone(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await ai.checkTranslation(sentence, input);
      setCheck(result);
      if (result.correct) {
        setDone(true);
        recordAnswer("writing", "translation", tries === 0);
        setScore((s) => ({ correct: s.correct + (tries === 0 ? 1 : 0), total: s.total + 1 }));
        return;
      }
      const nextTries = tries + 1;
      setTries(nextTries);
      if (nextTries === 1) {
        addMistake({
          id: `tr-${set.id}-${index}`,
          skill: "writing",
          topic: "translation",
          prompt: `Tarjima qil: ${sentence}`,
          correct: result.correction,
          yourAnswer: input,
          noteUz: result.hintUz,
          selfCheck: true,
        });
      }
      if (nextTries >= MAX_TRIES) {
        setDone(true);
        recordAnswer("writing", "translation", false);
        setScore((s) => ({ ...s, total: s.total + 1 }));
      }
    } catch (e) {
      setError(e instanceof AiError ? e.message : "AI xatosi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">🔁 Tarjima (ustozning gaplari)</h2>
          <span className="badge badge-primary badge-soft">
            ✔ {score.correct}/{score.total}
          </span>
        </div>
        <p className="text-sm text-base-content/70">
          Guruhdagi “30 ta gap tarjima” vazifalari. Oʻzbekcha gapni inglizchaga oʻgir. AI tekshiradi: xato boʻlsa avval <b>faqat maslahat</b> beradi, ikkinchi
          xatodan keyin toʻgʻri variantni koʻrsatadi.
        </p>
        {status && !hasAi ? (
          <div className="alert alert-warning alert-soft text-sm">AI ulanmagan — tarjima tekshirilmaydi. Hozircha yozib mashq qilishing mumkin.</div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {TRANSLATION_SETS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`btn btn-xs ${s.id === setId ? "btn-primary" : "btn-outline"}`}
              onClick={() => {
                setSetId(s.id);
                reset(0);
              }}
            >
              {s.title} ({s.sentences.length})
            </button>
          ))}
        </div>

        <div className="rounded-box bg-amber-500/10 p-5">
          <p className="text-xs text-base-content/60">
            {index + 1} / {set.sentences.length} · {set.title}
          </p>
          <p className="mt-1 text-2xl font-semibold">🇺🇿 {sentence}</p>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input input-bordered input-lg flex-1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="🇬🇧 Inglizcha tarjima…"
            disabled={done || busy}
            autoComplete="off"
            spellCheck={false}
            autoFocus
          />
          {!done ? (
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy || !input.trim()}>
              {busy ? <span className="loading loading-spinner loading-sm" /> : hasAi ? "Tekshirish" : "Keyingi"}
            </button>
          ) : null}
        </form>
        {error ? <p className="text-sm text-error">{error}</p> : null}

        {check && !done ? <Feedback tone="warning">Hali toʻgʻri emas. 💡 {check.hintUz} — tuzatib, qayta yubor.</Feedback> : null}
        {check && done ? (
          <Feedback tone={check.correct ? "success" : "error"}>
            <div>
              <p>{check.correct ? `✅ Toʻgʻri! ${check.hintUz}` : `❌ ${check.hintUz}`}</p>
              <p className="mt-1">
                Toʻgʻri variant: <b>{check.correction}</b>
              </p>
            </div>
          </Feedback>
        ) : null}

        {done ? (
          <button
            type="button"
            className="btn btn-primary w-fit self-end"
            onClick={() => reset(index + 1 >= set.sentences.length ? 0 : index + 1)}
            autoFocus
          >
            Keyingi gap →
          </button>
        ) : null}
      </div>
    </div>
  );
}
