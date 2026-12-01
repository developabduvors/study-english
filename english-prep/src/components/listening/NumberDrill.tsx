"use client";

import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { DRILL_LABELS, generateDrill, type Drill, type DrillKind } from "@/data/listening";
import { speakLines } from "@/lib/speech";
import { addMistake, recordAnswer } from "@/lib/progress";
import { isAnswerCorrect, pickRandom } from "@/lib/text";
import { Feedback, SpellingDiff } from "../ui";

const KINDS = Object.keys(DRILL_LABELS) as DrillKind[];
const SLOW_RATE = 0.7;

type Status = "ready" | "playing" | "answering" | "checked";

export function NumberDrill({ rate, maxPlays }: { rate: number; maxPlays: number }): ReactNode {
  const [kind, setKind] = useState<DrillKind | "mixed">("mixed");
  const [drill, setDrill] = useState<Drill | null>(null);
  const [status, setStatus] = useState<Status>("ready");
  const [plays, setPlays] = useState(0);
  const [input, setInput] = useState("");
  const [isRight, setIsRight] = useState(false);
  const [streak, setStreak] = useState(0);
  const [stats, setStats] = useState({ correct: 0, total: 0 });
  const cancelRef = useRef<(() => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => cancelRef.current?.(), []);

  function speak(target: Drill): void {
    setStatus("playing");
    setPlays((p) => p + 1);
    cancelRef.current = speakLines([{ text: target.spoken }], {
      rate,
      onEnd: () => {
        setStatus("answering");
        inputRef.current?.focus();
      },
    });
  }

  function nextDrill(): void {
    const target = generateDrill(kind === "mixed" ? pickRandom(KINDS) : kind);
    setDrill(target);
    setInput("");
    setPlays(0);
    speak(target);
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!drill || status === "checked" || input.trim() === "") return;
    const ok = isAnswerCorrect(input, drill.answers, { compact: drill.compact });
    setIsRight(ok);
    setStatus("checked");
    setStreak((s) => (ok ? s + 1 : 0));
    setStats((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    recordAnswer("listening", `drill-${drill.kind}`, ok);
    if (!ok) {
      addMistake({
        id: `drill-${drill.kind}-${drill.display}`,
        skill: "listening",
        topic: `drill-${drill.kind}`,
        prompt: `Eshit va yoz (${DRILL_LABELS[drill.kind]}). ${drill.formatUz}`,
        correct: drill.answers[0],
        accepted: drill.answers,
        yourAnswer: input,
        noteUz: `Audio: “${drill.spoken}”`,
        speak: drill.spoken,
      });
    }
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body">
        <h2 className="card-title">🔢 Raqam va harf diktanti (cheksiz)</h2>
        <p className="text-sm text-base-content/70">
          Gap <b>bir marta</b> aytiladi. Eshitib, darhol yoz. Telefon, narx, sana, familiya harflari — IELTS Listening Part 1ʼning eng koʻp ball
          yoʻqotiladigan joyi.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select className="select select-bordered select-sm" value={kind} onChange={(e) => setKind(e.target.value as DrillKind | "mixed")}>
            <option value="mixed">Aralash</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {DRILL_LABELS[k]}
              </option>
            ))}
          </select>
          <span className="badge badge-primary">🔥 Ketma-ket: {streak}</span>
          <span className="badge badge-ghost">
            {stats.correct}/{stats.total}
          </span>
        </div>

        {!drill || status === "ready" ? (
          <button type="button" className="btn btn-primary mt-4 w-fit" onClick={nextDrill}>
            ▶ Boshlash
          </button>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <p className="text-sm">
              <b>{DRILL_LABELS[drill.kind]}</b> — {drill.formatUz}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={inputRef}
                className="input input-bordered input-lg flex-1 font-mono"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={status === "checked"}
                placeholder={status === "playing" ? "Eshit…" : "Javobni yoz va Enter bos"}
                autoComplete="off"
                spellCheck={false}
              />
              {status !== "checked" ? (
                <button type="submit" className="btn btn-primary btn-lg">
                  Tekshirish
                </button>
              ) : null}
            </div>
            {status === "answering" && plays < maxPlays ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => speak(drill)}>
                🔁 Yana eshitish (mashq rejimi)
              </button>
            ) : null}
          </form>
        )}

        {drill && status === "checked" ? (
          <>
            <Feedback tone={isRight ? "success" : "error"}>
              <div className="space-y-1">
                <p>{isRight ? "✅ Toʻgʻri!" : `❌ Toʻgʻri javob: ${drill.display}`}</p>
                {!isRight ? (
                  <p>
                    Sening javobing: <SpellingDiff expected={drill.answers[0]} actual={input} />
                  </p>
                ) : null}
                <p className="text-xs opacity-80">Audio: “{drill.spoken}”</p>
              </div>
            </Feedback>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => speakLines([{ text: drill.spoken }], { rate })}>
                🔁 Qayta eshitish
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => speakLines([{ text: drill.spoken }], { rate: SLOW_RATE })}>
                🐢 Sekin eshitish
              </button>
            </div>
            <button type="button" className="btn btn-primary mt-3 w-fit" onClick={nextDrill} autoFocus>
              Keyingisi →
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
