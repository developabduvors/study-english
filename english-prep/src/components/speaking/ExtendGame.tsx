"use client";

import { useState, type ReactNode } from "react";
import { EXTEND_STEPS, PART1_QUESTIONS, type Part1Question } from "@/data/speaking";
import { recordAnswer } from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { hasPhrase } from "@/lib/speaking-check";
import { pickRandom, wordsOf } from "@/lib/text";
import { Feedback } from "../ui";
import { SpeakingAiFeedback } from "./SpeakingAiFeedback";
import { SpeechBox } from "./SpeechBox";

const MIN_WORDS = 30;
const REASON_WORDS = ["because", "since", "as", "that's why", "the reason"];
const EXAMPLE_WORDS = ["for example", "for instance", "like", "such as", "last", "once"];
const EXTRA_WORDS = ["but", "also", "however", "and", "although", "actually"];

interface Check {
  ok: boolean;
  text: string;
}

function evaluate(text: string): Check[] {
  const words = wordsOf(text).length;
  const anyOf = (list: string[]): boolean => list.some((w) => hasPhrase(text, w));
  return [
    { ok: words >= MIN_WORDS, text: `Uzunlik: ${words} soʻz (kamida ${MIN_WORDS})` },
    { ok: anyOf(REASON_WORDS), text: "Sabab bor (because …)" },
    { ok: anyOf(EXAMPLE_WORDS), text: "Misol bor (For example …)" },
    { ok: anyOf(EXTRA_WORDS), text: "Qoʻshimcha fikr bor (But / Also …)" },
  ];
}

export function ExtendGame(): ReactNode {
  const [question, setQuestion] = useState<Part1Question | null>(null);
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [spoken, setSpoken] = useState("");
  const [attempts, setAttempts] = useState(0);

  function newQuestion(): void {
    const q = pickRandom(PART1_QUESTIONS.filter((x) => x.id !== question?.id));
    setQuestion(q);
    setChecks(null);
    setSpoken("");
    setAttempts(0);
    speakLines([{ text: q.question }], { rate: 0.95 });
  }

  function check(text: string): void {
    if (!question) return;
    const result = evaluate(text);
    setChecks(result);
    setSpoken(text);
    setAttempts((a) => a + 1);
    recordAnswer("speaking", "part1-extend", result.every((c) => c.ok));
  }

  return (
    <div className="card bg-base-100">
      <div className="card-body gap-3">
        <h2 className="card-title">📈 Javobni uzaytir (Part 1)</h2>
        <p className="text-sm text-base-content/70">
          “Yes, I do.” deb toʻxtab qolma! Har bir javobni 4 qismdan qur — imtihonchi aynan shuni kutadi:
        </p>
        <ol className="grid gap-1 text-sm sm:grid-cols-2">
          {EXTEND_STEPS.map((s) => (
            <li key={s.key} className="rounded-box bg-base-200 px-3 py-2">
              {s.starterUz}
            </li>
          ))}
        </ol>

        {!question ? (
          <button type="button" className="btn btn-primary w-fit" onClick={newQuestion}>
            🎲 Savol olish
          </button>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 rounded-box bg-primary/10 p-4">
              <p className="flex-1 text-xl font-semibold">{question.question}</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => speakLines([{ text: question.question }], { rate: 0.95 })}>
                🔊
              </button>
            </div>
            <SpeechBox key={`${question.id}-${attempts}`} onDone={check} submitLabel="Baholash" />

            {checks ? (
              <Feedback tone={checks.every((c) => c.ok) ? "success" : "warning"}>
                <div>
                  <ul>
                    {checks.map((c) => (
                      <li key={c.text}>
                        {c.ok ? "✅" : "⚠️"} {c.text}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs">Sen: “{spoken}”</p>
                </div>
              </Feedback>
            ) : null}
            {checks ? <SpeakingAiFeedback key={attempts} task={`IELTS Speaking Part 1 question: ${question.question}`} transcript={spoken} /> : null}
            {attempts >= 1 ? (
              <details className="collapse-arrow collapse bg-base-200">
                <summary className="collapse-title text-sm font-semibold">💡 Namuna javob (oʻzing urinib koʻrganingdan keyin)</summary>
                <div className="collapse-content text-sm">{question.model}</div>
              </details>
            ) : null}
            <div className="flex gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={newQuestion}>
                Keyingi savol →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
