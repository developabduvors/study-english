"use client";

import { useState, type ReactNode } from "react";
import { SHADOW_SENTENCES } from "@/data/speaking";
import { recordAnswer } from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { coverage, missingWords } from "@/lib/speaking-check";
import { Feedback } from "../ui";
import { SpeechBox } from "./SpeechBox";

const PASS_SCORE = 0.85;

export function ShadowGame(): ReactNode {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<{ score: number; missing: string[]; text: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const sentence = SHADOW_SENTENCES[index];

  function play(rate: number): void {
    speakLines([{ text: sentence }], { rate });
  }

  function check(text: string): void {
    const score = coverage(sentence, text);
    setResult({ score, missing: missingWords(sentence, text), text });
    recordAnswer("speaking", "shadowing", score >= PASS_SCORE);
  }

  function go(delta: number): void {
    setIndex((i) => (i + delta + SHADOW_SENTENCES.length) % SHADOW_SENTENCES.length);
    setResult(null);
    setAttempt((a) => a + 1);
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-3">
        <h2 className="card-title">🦜 Shadowing — ulab gapirish</h2>
        <p className="text-sm text-base-content/70">
          Inglizlar soʻzlarni alohida aytmaydi: “What do you” → “Whaddaya”, “a lot of” → “alotta”. Gapni eshit, keyin <b>xuddi shunday ritmda</b>, bitta nafasda
          takrorla.
        </p>
        <div className="rounded-box bg-primary/10 p-5 text-center text-2xl font-semibold">{sentence}</div>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-outline" onClick={() => play(1)}>
            🔊 Normal
          </button>
          <button type="button" className="btn btn-outline" onClick={() => play(0.7)}>
            🐢 Sekin
          </button>
        </div>
        <SpeechBox key={`${index}-${attempt}`} onDone={check} submitLabel="Solishtirish" />
        {result ? (
          <Feedback tone={result.score >= PASS_SCORE ? "success" : "warning"}>
            <div>
              <p>
                Moslik: <b>{Math.round(result.score * 100)}%</b> {result.score >= PASS_SCORE ? "— zoʻr!" : "— yana urin."}
              </p>
              {result.missing.length > 0 ? <p>Tushib qolgan / notoʻgʻri eshitilgan: {result.missing.join(", ")}</p> : null}
            </div>
          </Feedback>
        ) : null}
        <div className="flex justify-between">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(-1)}>
            ← Oldingi
          </button>
          <span className="text-sm text-base-content/60">
            {index + 1} / {SHADOW_SENTENCES.length}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(1)}>
            Keyingi →
          </button>
        </div>
      </div>
    </div>
  );
}
