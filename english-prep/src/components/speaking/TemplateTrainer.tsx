"use client";

import { useState, type ReactNode } from "react";
import { EyeOff, Shuffle, Volume2 } from "lucide-react";
import { SPEAKING_TEMPLATES, TEMPLATE_QUESTIONS, type TemplateKind, type TemplateQuestion } from "@/data/teacher";
import { recordAnswer } from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { pickRandom } from "@/lib/text";
import { Feedback } from "../ui";
import { SpeakingAiFeedback } from "./SpeakingAiFeedback";
import { SpeechBox } from "./SpeechBox";

/** After this many full answers in a row the learner is nudged to hide the template. */
const MEMORIZE_AFTER = 3;

function pickQuestion(kind: TemplateKind | "all", current: TemplateQuestion | null): TemplateQuestion {
  const pool = TEMPLATE_QUESTIONS.filter((q) => (kind === "all" || q.kind === kind) && q.question !== current?.question);
  return pickRandom(pool);
}

export function TemplateTrainer(): ReactNode {
  const [kind, setKind] = useState<TemplateKind | "all">("all");
  const [question, setQuestion] = useState<TemplateQuestion | null>(null);
  const [hidden, setHidden] = useState(false);
  const [spoken, setSpoken] = useState("");
  const [results, setResults] = useState<boolean[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [streak, setStreak] = useState(0);

  function next(): void {
    const q = pickQuestion(kind, question);
    setQuestion(q);
    setResults(null);
    setSpoken("");
    setAttempt((a) => a + 1);
    speakLines([{ text: q.question }], { rate: 0.95 });
  }

  function check(text: string): void {
    if (!question) return;
    const steps = SPEAKING_TEMPLATES[question.kind].steps;
    const passed = steps.map((step) => step.patterns.some((p) => p.test(text)));
    const allOk = passed.every(Boolean);
    setSpoken(text);
    setResults(passed);
    setStreak((s) => (allOk ? s + 1 : 0));
    recordAnswer("speaking", "teacher-template", allOk);
  }

  const template = question ? SPEAKING_TEMPLATES[question.kind] : null;

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">👩‍🏫 Ustoz shabloni bilan javob</h2>
          <span className="badge badge-primary badge-soft">🔥 {streak} ketma-ket</span>
        </div>
        <p className="text-sm text-base-content/70">
          Ustozing har hafta “3 ta speaking savolni mening shablonim bilan tuzib, yodlab kelinglar” deydi. Shu yerda har bir savolga shablon bilan{" "}
          <b>ovoz chiqarib</b> javob ber — tizim shablonning 4 qismi ham borligini tekshiradi.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <select className="select select-bordered select-sm" value={kind} onChange={(e) => setKind(e.target.value as TemplateKind | "all")}>
            <option value="all">Aralash savollar</option>
            <option value="like">Do you like…?</option>
            <option value="favourite">What is your favourite…?</option>
          </select>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="toggle toggle-sm toggle-primary" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
            <EyeOff className="size-4" /> Yodlash rejimi (shablon yashirin)
          </label>
          <button type="button" className="btn btn-primary btn-sm gap-1" onClick={next}>
            <Shuffle className="size-4" /> {question ? "Keyingi savol" : "Savol olish"}
          </button>
        </div>
        {!hidden && streak >= MEMORIZE_AFTER ? (
          <Feedback tone="info">Zoʻr! {streak} marta ketma-ket toʻliq javob berding — endi “Yodlash rejimi”ni yoq, imtihonda shablon koʻrinmaydi.</Feedback>
        ) : null}

        {question && template ? (
          <>
            <div className="flex items-center gap-3 rounded-box bg-rose-500/10 p-4">
              <p className="flex-1 text-xl font-semibold">{question.question}</p>
              <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => speakLines([{ text: question.question }], { rate: 0.95 })} aria-label="Eshitish">
                <Volume2 className="size-5" />
              </button>
            </div>

            <ol className="grid gap-2 sm:grid-cols-2">
              {template.steps.map((step, i) => {
                const state = results ? (results[i] ? "ok" : "missing") : "idle";
                return (
                  <li
                    key={step.label}
                    className={`rounded-xl border p-3 text-sm ${state === "ok" ? "border-success/50 bg-success/10" : state === "missing" ? "border-error/50 bg-error/10" : "border-base-300"}`}
                  >
                    <span className="font-bold">
                      {state === "ok" ? "✅ " : state === "missing" ? "❌ " : `${i + 1}. `}
                      {step.label}
                    </span>
                    {!hidden || results ? <span className="mt-1 block font-mono text-xs text-base-content/70">{step.starter}</span> : null}
                  </li>
                );
              })}
            </ol>

            <SpeechBox key={attempt} onDone={check} submitLabel="Shablonni tekshir" />

            {results ? (
              <Feedback tone={results.every(Boolean) ? "success" : "warning"}>
                {results.every(Boolean)
                  ? "Shablonning hamma qismi bor! Endi ravonroq — toʻxtamasdan, bitta nafasda ayt."
                  : "Qizil qismlar tushib qoldi. Shablonga qarab, yana bir marta toʻliq ayt."}
              </Feedback>
            ) : null}
            {results ? (
              <details className="collapse-arrow collapse bg-base-200">
                <summary className="collapse-title text-sm font-semibold">💡 Ustozning namunasi</summary>
                <div className="collapse-content text-sm">{template.model}</div>
              </details>
            ) : null}
            {results ? <SpeakingAiFeedback key={`ai-${attempt}-${spoken.length}`} task={`IELTS Speaking Part 1: ${question.question} (answer with the teacher's template)`} transcript={spoken} /> : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
