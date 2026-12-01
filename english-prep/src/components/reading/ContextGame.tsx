"use client";

import { useState, type ReactNode } from "react";
import { CONTEXT_ITEMS, type ContextItem } from "@/data/reading";
import { addMistake, recordAnswer } from "@/lib/progress";
import { shuffle } from "@/lib/text";
import { Feedback, GameSummary } from "../ui";

export function ContextGame(): ReactNode {
  const [queue, setQueue] = useState<ContextItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  function start(): void {
    setQueue(shuffle(CONTEXT_ITEMS).map((item) => ({ ...item, options: shuffle(item.options) })));
    setIndex(0);
    setWrong([]);
    setDone(false);
    setCorrectCount(0);
    setFinished(false);
  }

  if (!queue) {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🕵️ Kontekstdan top</h2>
          <p>
            Imtihonda lugʻat yoʻq. Notanish soʻzni <b>atrofdagi gapdan</b> taxmin qilishni oʻrgan. Avval gapni oʻqi, keyin variant tanla.
          </p>
          <button type="button" className="btn btn-primary w-fit" onClick={start}>
            Boshlash
          </button>
        </div>
      </div>
    );
  }

  const item = queue[index];
  if (finished || !item) {
    return <GameSummary score={correctCount * 10} correct={correctCount} total={queue.length} onRestart={start} />;
  }

  function choose(option: string): void {
    if (done) return;
    if (option === item.answer) {
      if (wrong.length === 0) setCorrectCount((c) => c + 1);
      recordAnswer("reading", "context", wrong.length === 0);
      setDone(true);
      return;
    }
    if (wrong.length === 0) {
      addMistake({
        id: `ctx-${item.id}`,
        skill: "reading",
        topic: "context",
        prompt: `“${item.sentence}” — “${item.word}” nimani bildiradi?`,
        correct: item.answer,
        options: CONTEXT_ITEMS.find((c) => c.id === item.id)?.options,
        yourAnswer: option,
        noteUz: item.clueUz,
      });
    }
    const nextWrong = [...wrong, option];
    setWrong(nextWrong);
    if (nextWrong.length >= 2) {
      recordAnswer("reading", "context", false);
      setDone(true);
    }
  }

  function next(): void {
    if (!queue || index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setWrong([]);
    setDone(false);
  }

  const parts = item.sentence.split(item.word);

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body">
        <span className="badge badge-outline">
          {index + 1} / {queue.length}
        </span>
        <p className="my-4 text-xl leading-relaxed">
          {parts[0]}
          <b className="rounded bg-primary/20 px-1 text-primary">{item.word}</b>
          {parts.slice(1).join(item.word)}
        </p>
        <p className="text-sm text-base-content/70">“{item.word}” soʻzi nimani bildiradi?</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {item.options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={done || wrong.includes(option)}
              onClick={() => choose(option)}
              className={`btn ${done && option === item.answer ? "btn-success" : wrong.includes(option) ? "btn-error btn-outline" : "btn-outline"}`}
            >
              {option}
            </button>
          ))}
        </div>
        {!done && wrong.length === 1 ? <Feedback tone="warning">Notoʻgʻri. Ishora: {item.clueUz}</Feedback> : null}
        {done ? (
          <>
            <Feedback tone={wrong.length >= 2 ? "error" : "success"}>
              {wrong.length >= 2 ? `Javob: ${item.answer}. ${item.clueUz}` : "✅ Toʻgʻri! Kontekst — eng yaxshi lugʻat."}
            </Feedback>
            <button type="button" className="btn btn-primary mt-3 w-fit self-end" onClick={next} autoFocus>
              Keyingi →
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
