"use client";

import { useState, type ReactNode } from "react";
import { CONNECT_ITEMS, type ConnectItem } from "@/data/speaking";
import { addMistake, recordAnswer } from "@/lib/progress";
import { coverage, hasPhrase } from "@/lib/speaking-check";
import { shuffle } from "@/lib/text";
import { Feedback, GameSummary } from "../ui";
import { SpeechBox } from "./SpeechBox";

const MIN_COVERAGE = 0.6;

const CONNECTOR_HELP_UZ =
  "Oʻyla: 2-gap 1-gapning NATIJASImi (so)? SABABImi (because)? QARAMA-QARSHImi (but / although)? Bir vaqtda boʻldimi (when)? Shunchaki qoʻshimchami (and)?";

type Phase = "choose" | "speak" | "result";

export function ConnectGame(): ReactNode {
  const [queue, setQueue] = useState<ConnectItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("choose");
  const [wrong, setWrong] = useState<string[]>([]);
  const [connector, setConnector] = useState("");
  const [spoken, setSpoken] = useState("");
  const [spokenOk, setSpokenOk] = useState(false);
  const [good, setGood] = useState(0);
  const [finished, setFinished] = useState(false);

  function start(): void {
    setQueue(shuffle(CONNECT_ITEMS).slice(0, 8).map((it) => ({ ...it, options: shuffle(it.options) })));
    setIndex(0);
    resetItem();
    setGood(0);
    setFinished(false);
  }

  function resetItem(): void {
    setPhase("choose");
    setWrong([]);
    setConnector("");
    setSpoken("");
    setSpokenOk(false);
  }

  if (!queue) {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🔗 Gaplarni bogʻla</h2>
          <p>
            Ikkita qisqa gapni bitta uzun gapga aylantir: avval toʻgʻri bogʻlovchini tanla, keyin <b>butun gapni ovoz chiqarib ayt</b>. Shu bilan soʻzlarni
            bir-biriga ulab gapirish odatlanasan.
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
    return <GameSummary score={good * 10} correct={good} total={queue.length} onRestart={start} />;
  }

  function choose(option: string): void {
    if (phase !== "choose") return;
    if (item.correct.includes(option)) {
      setConnector(option);
      setPhase("speak");
      return;
    }
    if (wrong.length === 0) {
      addMistake({
        id: `sc-${item.id}`,
        skill: "speaking",
        topic: "connectors",
        prompt: `Bogʻla: “${item.first}” + “${item.second}”`,
        correct: item.correct[0],
        accepted: item.correct,
        options: CONNECT_ITEMS.find((c) => c.id === item.id)?.options,
        yourAnswer: option,
        noteUz: item.model,
      });
    }
    setWrong((w) => [...w, option]);
  }

  function checkSpeech(text: string): void {
    const ok = hasPhrase(text, connector) && coverage(`${item.first} ${item.second}`, text) >= MIN_COVERAGE;
    setSpoken(text);
    setSpokenOk(ok);
    const isPerfect = ok && wrong.length === 0;
    if (isPerfect) setGood((g) => g + 1);
    recordAnswer("speaking", "connectors", isPerfect);
    setPhase("result");
  }

  function next(): void {
    if (!queue || index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    resetItem();
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-3">
        <span className="badge badge-outline">
          {index + 1} / {queue.length}
        </span>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-box bg-base-200 p-4 text-lg">{item.first}</div>
          <div className="rounded-box bg-base-200 p-4 text-lg">{item.second}</div>
        </div>

        {phase === "choose" ? (
          <>
            <p className="text-sm">Qaysi bogʻlovchi mos?</p>
            <div className="flex flex-wrap gap-2">
              {item.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={wrong.includes(option)}
                  onClick={() => choose(option)}
                  className={`btn btn-lg ${wrong.includes(option) ? "btn-error btn-outline" : "btn-outline"}`}
                >
                  {option}
                </button>
              ))}
            </div>
            {wrong.length > 0 ? <Feedback tone="warning">Notoʻgʻri. {CONNECTOR_HELP_UZ}</Feedback> : null}
          </>
        ) : null}

        {phase === "speak" ? (
          <>
            <Feedback tone="success">
              ✅ “{connector}” toʻgʻri! Endi ikkala gapni “{connector}” bilan bitta gap qilib, toʻxtamasdan ayt.
            </Feedback>
            <SpeechBox onDone={checkSpeech} />
          </>
        ) : null}

        {phase === "result" ? (
          <>
            <Feedback tone={spokenOk ? "success" : "warning"}>
              <div>
                <p>{spokenOk ? "✅ Ajoyib, gap toʻliq va bogʻlangan!" : "Gapingda bogʻlovchi yoki muhim soʻzlar tushib qoldi. Namunani oʻqib, yana 2 marta ayt."}</p>
                <p className="mt-1 text-xs">Sen: “{spoken}”</p>
                <p className="mt-1">
                  Namuna: <b>{item.model}</b>
                </p>
              </div>
            </Feedback>
            <div className="flex justify-end gap-2">
              {!spokenOk ? (
                <button type="button" className="btn btn-outline" onClick={() => setPhase("speak")}>
                  Qayta aytish
                </button>
              ) : null}
              <button type="button" className="btn btn-primary" onClick={next}>
                Keyingi →
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
