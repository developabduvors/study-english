"use client";

import { useCallback, useState, type ReactNode } from "react";
import { GRAMMAR_TOPICS, type ChoiceItem, type GrammarTopic } from "@/data/grammar";
import { addMistake, recordAnswer } from "@/lib/progress";
import { shuffle } from "@/lib/text";
import { Countdown } from "../Countdown";
import { Feedback, GameSummary } from "../ui";

const RACE_SECONDS = 150;
const FIRST_TRY_POINTS = 10;
const SECOND_TRY_POINTS = 4;

type Phase = "intro" | "play" | "done";
type Status = "asking" | "correct" | "revealed";

export function TenseRace({ topic, items }: { topic: GrammarTopic | "all"; items: ChoiceItem[] }): ReactNode {
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(0);
  const [queue, setQueue] = useState<ChoiceItem[]>([]);
  const [index, setIndex] = useState(0);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("asking");
  const [score, setScore] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [weakTopics, setWeakTopics] = useState<GrammarTopic[]>([]);

  const finish = useCallback(() => setPhase("done"), []);

  function start(): void {
    const pool = items.filter((item) => topic === "all" || item.topic === topic);
    setQueue(shuffle(pool).map((item) => ({ ...item, options: shuffle(item.options) })));
    setIndex(0);
    setWrongPicks([]);
    setStatus("asking");
    setScore(0);
    setFirstTry(0);
    setAnswered(0);
    setWeakTopics([]);
    setRound((r) => r + 1);
    setPhase("play");
  }

  const item = queue[index];

  function choose(option: string): void {
    if (status !== "asking" || !item) return;
    if (option === item.answer) {
      const isFirst = wrongPicks.length === 0;
      setScore((s) => s + (isFirst ? FIRST_TRY_POINTS : SECOND_TRY_POINTS));
      if (isFirst) setFirstTry((c) => c + 1);
      recordAnswer("grammar", item.topic, isFirst);
      setAnswered((a) => a + 1);
      setStatus("correct");
      return;
    }
    addMistake({
      id: `g-${item.id}`,
      skill: "grammar",
      topic: item.topic,
      prompt: item.sentence,
      correct: item.answer,
      options: item.options,
      yourAnswer: option,
      noteUz: item.explainUz,
    });
    setWeakTopics((prev) => (prev.includes(item.topic) ? prev : [...prev, item.topic]));
    if (wrongPicks.length === 0) {
      setWrongPicks([option]);
      return;
    }
    setWrongPicks((prev) => [...prev, option]);
    recordAnswer("grammar", item.topic, false);
    setAnswered((a) => a + 1);
    setStatus("revealed");
  }

  function next(): void {
    if (index + 1 >= queue.length) {
      setPhase("done");
      return;
    }
    setIndex((i) => i + 1);
    setWrongPicks([]);
    setStatus("asking");
  }

  if (phase === "intro") {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🏎️ Tense Race</h2>
          <p>
            {RACE_SECONDS / 60} daqiqa ichida imkon qadar koʻp savolga javob ber. Birinchi urinishda toʻgʻri — {FIRST_TRY_POINTS} ball.
            Xato qilsang, javob <b>koʻrsatilmaydi</b>: avval qoida eslatiladi, yana bir urinish beriladi ({SECOND_TRY_POINTS} ball).
            Ikkinchi marta ham xato boʻlsa, javob ochiladi va xatolar daftaringga tushadi.
          </p>
          <button type="button" className="btn btn-primary w-fit" onClick={start}>
            Boshlash
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done" || !item) {
    return (
      <GameSummary score={score} correct={firstTry} total={answered} onRestart={start}>
        {weakTopics.length > 0 ? (
          <div className="text-left">
            <p className="font-semibold">Takrorlash kerak boʻlgan mavzular:</p>
            <ul className="list-inside list-disc">
              {weakTopics.map((t) => (
                <li key={t}>{GRAMMAR_TOPICS[t].title}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </GameSummary>
    );
  }

  const rule = GRAMMAR_TOPICS[item.topic];
  const [before, after] = item.sentence.split("___");

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="badge badge-outline">{rule.title}</span>
          <div className="flex items-center gap-2">
            <span className="badge badge-lg badge-primary">⭐ {score}</span>
            <Countdown key={round} seconds={RACE_SECONDS} running={phase === "play"} onDone={finish} />
          </div>
        </div>

        <p className="my-6 text-center text-2xl font-medium leading-relaxed">
          {before}
          <span className="mx-1 inline-block min-w-16 border-b-4 border-primary px-2 text-primary">
            {status === "asking" ? "?" : item.answer}
          </span>
          {after}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {item.options.map((option) => {
            const isWrong = wrongPicks.includes(option);
            const isAnswer = status !== "asking" && option === item.answer;
            return (
              <button
                key={option}
                type="button"
                disabled={isWrong}
                aria-disabled={status !== "asking"}
                onClick={() => choose(option)}
                className={`btn btn-lg ${isAnswer ? "btn-success" : isWrong ? "btn-error btn-outline" : "btn-outline"}`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {status === "asking" && wrongPicks.length === 1 ? (
          <Feedback tone="warning">
            <div>
              <p className="font-semibold">Notoʻgʻri. Javobni aytmayman — qoidani esla va yana urin:</p>
              <p className="mt-1">{rule.ruleUz}</p>
              <p className="mt-1 font-mono text-xs">{rule.formula}</p>
            </div>
          </Feedback>
        ) : null}
        {status === "correct" ? <Feedback tone="success">✅ Toʻgʻri! {item.explainUz}</Feedback> : null}
        {status === "revealed" ? (
          <Feedback tone="error">
            ❌ Toʻgʻri javob: <b>{item.answer}</b>. {item.explainUz} (Xatolar daftariga qoʻshildi.)
          </Feedback>
        ) : null}

        {status !== "asking" ? (
          <button type="button" className="btn btn-primary mt-4 w-fit self-end" onClick={next} autoFocus>
            Keyingi →
          </button>
        ) : null}
        <p className="text-right text-xs text-base-content/60">
          {index + 1} / {queue.length}
        </p>
      </div>
    </div>
  );
}
