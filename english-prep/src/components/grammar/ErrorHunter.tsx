"use client";

import { useState, type SubmitEvent, type ReactNode } from "react";
import { GRAMMAR_TOPICS, type ErrorItem, type GrammarTopic } from "@/data/grammar";
import { addMistake, recordAnswer } from "@/lib/progress";
import { isAnswerCorrect, shuffle } from "@/lib/text";
import { Feedback, GameSummary } from "../ui";

const POINTS_FIND = 5;
const POINTS_FIX = 5;

type Step = "find" | "fix" | "done";

export function ErrorHunter({ topic, items }: { topic: GrammarTopic | "all"; items: ErrorItem[] }): ReactNode {
  const [queue, setQueue] = useState<ErrorItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<Step>("find");
  const [wrongClicks, setWrongClicks] = useState<number[]>([]);
  const [fixInput, setFixInput] = useState("");
  const [fixTries, setFixTries] = useState(0);
  const [cleanItem, setCleanItem] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [perfect, setPerfect] = useState(0);
  const [finished, setFinished] = useState(false);

  function start(): void {
    const pool = items.filter((item) => topic === "all" || item.topic === topic);
    setQueue(shuffle(pool).slice(0, 10));
    setIndex(0);
    resetItem();
    setScore(0);
    setPerfect(0);
    setFinished(false);
  }

  function resetItem(): void {
    setStep("find");
    setWrongClicks([]);
    setFixInput("");
    setFixTries(0);
    setCleanItem(true);
    setRevealed(false);
  }

  if (!queue) {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🔎 Error Hunter</h2>
          <p>
            Har bir gapda <b>bitta xato</b> bor. 1) Xato soʻzni bos. 2) Toʻgʻrisini yoz. Bu imtihondagi “find the mistake” va
            yozuvdagi xatolaringni koʻrishni oʻrgatadi.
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
    return <GameSummary score={score} correct={perfect} total={queue.length} onRestart={start} />;
  }

  const rule = GRAMMAR_TOPICS[item.topic];

  function markMistake(answer: string): void {
    if (!cleanItem) return;
    setCleanItem(false);
    addMistake({
      id: `gerr-${item.id}`,
      skill: "grammar",
      topic: item.topic,
      prompt: `Xatoni toʻgʻrila: “${item.words.join(" ")}” — “${item.words[item.wrongIndex]}” oʻrniga nima boʻladi?`,
      correct: item.correction[0],
      accepted: item.correction,
      yourAnswer: answer,
      noteUz: item.explainUz,
    });
  }

  function clickWord(wordIndex: number): void {
    if (step !== "find") return;
    if (wordIndex === item.wrongIndex) {
      if (wrongClicks.length === 0) setScore((s) => s + POINTS_FIND);
      setStep("fix");
      return;
    }
    markMistake(item.words[wordIndex]);
    const nextWrong = [...wrongClicks, wordIndex];
    setWrongClicks(nextWrong);
    if (nextWrong.length >= 2) setStep("fix");
  }

  function submitFix(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (step !== "fix" || fixInput.trim() === "") return;
    if (isAnswerCorrect(fixInput, item.correction)) {
      if (fixTries === 0) setScore((s) => s + POINTS_FIX);
      const isPerfect = cleanItem && fixTries === 0;
      if (isPerfect) setPerfect((p) => p + 1);
      recordAnswer("grammar", item.topic, isPerfect);
      setStep("done");
      return;
    }
    markMistake(fixInput);
    const tries = fixTries + 1;
    setFixTries(tries);
    setFixInput("");
    if (tries >= 2) {
      recordAnswer("grammar", item.topic, false);
      setRevealed(true);
      setStep("done");
    }
  }

  function next(): void {
    if (!queue || index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    resetItem();
  }

  const wrongWordFound = step !== "find";
  const correction = item.correction[0];

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body">
        <div className="flex items-center justify-between">
          <span className="badge badge-outline">
            {index + 1} / {queue.length}
          </span>
          <span className="badge badge-lg badge-primary">⭐ {score}</span>
        </div>

        <p className="mt-4 text-sm text-base-content/70">{step === "find" ? "1-qadam: xato soʻzni bos" : step === "fix" ? "2-qadam: toʻgʻri shaklini yoz" : "Natija"}</p>
        <div className="my-4 flex flex-wrap justify-center gap-2">
          {item.words.map((word, wordIndex) => {
            const isTarget = wordIndex === item.wrongIndex && wrongWordFound;
            const isWrongClick = wrongClicks.includes(wordIndex);
            return (
              <button
                key={`${word}-${wordIndex}`}
                type="button"
                onClick={() => clickWord(wordIndex)}
                disabled={step !== "find" || isWrongClick}
                className={`btn btn-lg normal-case ${isTarget ? "btn-warning" : isWrongClick ? "btn-ghost line-through opacity-50" : "btn-outline"}`}
              >
                {word}
              </button>
            );
          })}
        </div>

        {step === "find" && wrongClicks.length === 1 ? (
          <Feedback tone="warning">
            Bu soʻz toʻgʻri. Maslahat — mavzu: <b>{rule.title}</b>. {rule.ruleUz}
          </Feedback>
        ) : null}
        {step === "fix" && wrongClicks.length >= 2 ? (
          <Feedback tone="info">Xato soʻz sariq rangda koʻrsatildi. Endi uni toʻgʻrila.</Feedback>
        ) : null}

        {step === "fix" ? (
          <form onSubmit={submitFix} className="flex flex-col gap-2 sm:flex-row">
            <input
              className="input input-bordered input-lg flex-1"
              placeholder={`“${item.words[item.wrongIndex]}” oʻrniga…`}
              value={fixInput}
              onChange={(e) => setFixInput(e.target.value)}
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn btn-primary btn-lg">
              Tekshirish
            </button>
          </form>
        ) : null}
        {step === "fix" && fixTries === 1 ? (
          <Feedback tone="warning">
            Notoʻgʻri. Maslahat: toʻgʻri soʻz <b>“{correction[0]}”</b> harfi bilan boshlanadi, {correction.length} ta belgidan iborat. {rule.formula}
          </Feedback>
        ) : null}

        {step === "done" ? (
          <>
            <Feedback tone={revealed ? "error" : "success"}>
              {revealed ? "❌ " : "✅ "}
              Toʻgʻri gap:{" "}
              <b>
                {item.words.map((w, i) => (i === item.wrongIndex ? correction : w)).join(" ")}
              </b>
              <br />
              {item.explainUz}
            </Feedback>
            <button type="button" className="btn btn-primary mt-4 w-fit self-end" onClick={next} autoFocus>
              Keyingi →
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
