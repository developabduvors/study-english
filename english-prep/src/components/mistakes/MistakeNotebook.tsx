"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import {
  EMPTY_MISTAKES,
  MISTAKE_CLEAR_STREAK,
  MISTAKES_KEY,
  SKILL_LABELS,
  reviewMistake,
  type Mistake,
  type Skill,
} from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { useStored } from "@/lib/storage";
import { isAnswerCorrect, shuffle } from "@/lib/text";
import { Feedback } from "../ui";

const REVIEW_SIZE = 10;

export function MistakeNotebook(): ReactNode {
  const [mistakes] = useStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const [filter, setFilter] = useState<Skill | "all">("all");
  const [session, setSession] = useState<Mistake[] | null>(null);

  const visible = mistakes.filter((m) => filter === "all" || m.skill === filter);
  const counts = mistakes.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.skill]: (acc[m.skill] ?? 0) + 1 }), {});

  if (session) {
    return <ReviewSession items={session} onExit={() => setSession(null)} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`btn btn-sm ${filter === "all" ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter("all")}>
            Hammasi ({mistakes.length})
          </button>
          {(Object.keys(SKILL_LABELS) as Skill[]).map((skill) => (
            <button key={skill} type="button" className={`btn btn-sm ${filter === skill ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter(skill)}>
              {SKILL_LABELS[skill]} ({counts[skill] ?? 0})
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={visible.length === 0}
          onClick={() => setSession(shuffle(visible).slice(0, REVIEW_SIZE))}
        >
          🔁 Takrorlashni boshlash ({Math.min(visible.length, REVIEW_SIZE)})
        </button>
      </div>
      <p className="text-sm text-base-content/70">
        Har bir xato ketma-ket {MISTAKE_CLEAR_STREAK} marta toʻgʻri javob bersang, daftardan oʻchadi. Har kuni 10 daqiqa takrorla — eng tez natija shu yerdan
        keladi.
      </p>

      {visible.length === 0 ? (
        <div className="card bg-base-100">
          <div className="card-body items-center text-center">
            <p className="text-4xl">🎉</p>
            <p>Bu yerda xato yoʻq. Mashq qil — xatolar avtomatik shu yerga tushadi.</p>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-2 md:grid-cols-2">
          {visible.map((m) => (
            <div key={m.id} className="card bg-base-100">
              <div className="card-body gap-1 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="badge badge-outline badge-sm">{SKILL_LABELS[m.skill]}</span>
                  <span className="text-xs text-base-content/50">
                    {m.addedAt} · {"●".repeat(m.streak)}
                    {"○".repeat(MISTAKE_CLEAR_STREAK - m.streak)}
                  </span>
                </div>
                <p className="font-medium">{m.prompt}</p>
                <p>
                  <span className="text-error line-through">{m.yourAnswer}</span> → <b className="text-success">{m.correct}</b>
                </p>
                {m.noteUz ? <p className="text-base-content/70">{m.noteUz}</p> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewSession({ items, onExit }: { items: Mistake[]; onExit: () => void }): ReactNode {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const item = items[index];

  if (!item) {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body items-center text-center">
          <h2 className="card-title">Takrorlash tugadi</h2>
          <p>
            {correctCount} / {items.length} toʻgʻri
          </p>
          <button type="button" className="btn btn-primary" onClick={onExit}>
            Daftarga qaytish
          </button>
        </div>
      </div>
    );
  }

  function answer(value: string): void {
    if (result !== null || value.trim() === "") return;
    const ok = isAnswerCorrect(value, item.accepted ?? [item.correct], { compact: item.skill === "listening" });
    setResult(ok);
    if (ok) setCorrectCount((c) => c + 1);
    reviewMistake(item.id, ok);
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    answer(input);
  }

  function next(): void {
    setIndex((i) => i + 1);
    setInput("");
    setResult(null);
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-3">
        <div className="flex items-center justify-between">
          <span className="badge badge-outline">
            {index + 1} / {items.length} · {SKILL_LABELS[item.skill]}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onExit}>
            ✕ Chiqish
          </button>
        </div>
        <p className="text-xl font-medium">{item.prompt}</p>
        {item.speak ? (
          <button type="button" className="btn btn-outline btn-sm w-fit" onClick={() => speakLines([{ text: item.speak ?? "" }], { rate: 1 })}>
            🔊 Eshitish
          </button>
        ) : null}

        {item.selfCheck ? (
          <SelfCheck key={item.id} correct={item.correct} onResult={(ok) => {
            setResult(ok);
            if (ok) setCorrectCount((c) => c + 1);
            reviewMistake(item.id, ok);
          }} />
        ) : item.options ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {item.options.map((option) => (
              <button
                key={option}
                type="button"
                disabled={result !== null}
                onClick={() => {
                  setInput(option);
                  answer(option);
                }}
                className={`btn ${result !== null && option === item.correct ? "btn-success" : result === false && option === input ? "btn-error" : "btn-outline"}`}
              >
                {option}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={submit} className="flex gap-2">
            <input
              className="input input-bordered flex-1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={result !== null}
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn btn-primary" disabled={result !== null}>
              Tekshirish
            </button>
          </form>
        )}

        {result !== null && !item.selfCheck ? (
          <>
            <Feedback tone={result ? "success" : "error"}>
              <div>
                <p>{result ? "✅ Toʻgʻri!" : `❌ Toʻgʻri javob: ${item.correct}`}</p>
                {item.noteUz ? <p className="text-xs">{item.noteUz}</p> : null}
              </div>
            </Feedback>
            <button type="button" className="btn btn-primary w-fit self-end" onClick={next} autoFocus>
              Keyingi →
            </button>
          </>
        ) : null}
        {result !== null && item.selfCheck ? (
          <button type="button" className="btn btn-primary w-fit self-end" onClick={next} autoFocus>
            Keyingi →
          </button>
        ) : null}
      </div>
    </div>
  );
}

function SelfCheck({ correct, onResult }: { correct: string; onResult: (ok: boolean) => void }): ReactNode {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const [answered, setAnswered] = useState(false);
  return (
    <div className="space-y-2">
      <textarea className="textarea textarea-bordered w-full" rows={3} value={text} onChange={(e) => setText(e.target.value)} disabled={shown} placeholder="Avval oʻzing yoz…" />
      {!shown ? (
        <button type="button" className="btn btn-primary btn-sm" disabled={text.trim() === ""} onClick={() => setShown(true)}>
          Namuna bilan solishtirish
        </button>
      ) : (
        <>
          <Feedback tone="info">Namuna: {correct}</Feedback>
          {!answered ? (
            <div className="flex gap-2">
              <button type="button" className="btn btn-success btn-sm" onClick={() => { setAnswered(true); onResult(true); }}>
                ✅ Men ham toʻgʻri yozdim
              </button>
              <button type="button" className="btn btn-error btn-sm" onClick={() => { setAnswered(true); onResult(false); }}>
                ❌ Xatom bor edi
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
