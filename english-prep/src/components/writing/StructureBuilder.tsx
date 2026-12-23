"use client";

import { useState, type ReactNode } from "react";
import { BUILDER_ITEMS, DEFAULT_STRUCTURES, type BuilderItem } from "@/data/writing";
import { addMistake, recordAnswer } from "@/lib/progress";
import { shuffle } from "@/lib/text";
import { Feedback, GameSummary } from "../ui";

interface Chip {
  id: number;
  text: string;
}

const ROUND_SIZE = 8;

function patternOf(item: BuilderItem): string {
  return DEFAULT_STRUCTURES.find((s) => s.id === item.structureId)?.pattern ?? "";
}

export function StructureBuilder(): ReactNode {
  const [queue, setQueue] = useState<BuilderItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [pool, setPool] = useState<Chip[]>([]);
  const [placed, setPlaced] = useState<Chip[]>([]);
  const [tries, setTries] = useState(0);
  const [showPattern, setShowPattern] = useState(false);
  const [status, setStatus] = useState<"building" | "correct" | "revealed">("building");
  const [perfect, setPerfect] = useState(0);
  const [finished, setFinished] = useState(false);

  function load(item: BuilderItem): void {
    setPool(shuffle(item.chunks.map((text, id) => ({ id, text }))));
    setPlaced([]);
    setTries(0);
    setShowPattern(false);
    setStatus("building");
  }

  function start(): void {
    const list = shuffle(BUILDER_ITEMS).slice(0, ROUND_SIZE);
    setQueue(list);
    setIndex(0);
    setPerfect(0);
    setFinished(false);
    load(list[0]);
  }

  if (!queue) {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🧱 Struktura quruvchi</h2>
          <p>Boʻlaklarni toʻgʻri tartibda ter va strukturali gap yasa. Xato qilsang, avval struktura formulasi koʻrsatiladi — javob emas.</p>
          <button type="button" className="btn btn-primary w-fit" onClick={start}>
            Boshlash
          </button>
        </div>
      </div>
    );
  }

  const item = queue[index];
  if (finished || !item) {
    return <GameSummary score={perfect * 10} correct={perfect} total={queue.length} onRestart={start} />;
  }

  function check(): void {
    const ok = placed.every((chip, i) => chip.id === i);
    if (ok) {
      if (tries === 0) setPerfect((p) => p + 1);
      recordAnswer("writing", "builder", tries === 0);
      setStatus("correct");
      return;
    }
    if (tries === 0) {
      addMistake({
        id: `wb-${item.id}`,
        skill: "writing",
        topic: "builder",
        prompt: `Struktura bilan gap tuz: ${patternOf(item)} — (${item.uz})`,
        correct: item.chunks.join(" "),
        yourAnswer: placed.map((c) => c.text).join(" "),
        noteUz: `Struktura: ${patternOf(item)}`,
        selfCheck: true,
      });
    }
    const nextTries = tries + 1;
    setTries(nextTries);
    setShowPattern(true);
    if (nextTries >= 3) {
      recordAnswer("writing", "builder", false);
      setStatus("revealed");
      return;
    }
    setPool(shuffle([...pool, ...placed]));
    setPlaced([]);
  }

  function next(): void {
    if (!queue || index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    load(queue[index + 1]);
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body">
        <span className="badge badge-outline">
          {index + 1} / {queue.length}
        </span>
        <p className="mt-2 text-base-content/70">🇺🇿 {item.uz}</p>
        {showPattern ? <p className="font-mono text-primary">Struktura: {patternOf(item)}</p> : null}

        <div className="my-3 flex min-h-16 flex-wrap items-center gap-2 rounded-box border-2 border-dashed border-base-300 p-3">
          {placed.length === 0 ? <span className="text-base-content/40">Boʻlaklarni bos…</span> : null}
          {placed.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="btn btn-primary normal-case"
              disabled={status !== "building"}
              onClick={() => {
                setPlaced((p) => p.filter((c) => c.id !== chip.id));
                setPool((p) => [...p, chip]);
              }}
            >
              {chip.text}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {pool.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="btn btn-outline normal-case"
              onClick={() => {
                setPool((p) => p.filter((c) => c.id !== chip.id));
                setPlaced((p) => [...p, chip]);
              }}
            >
              {chip.text}
            </button>
          ))}
        </div>

        {status === "building" && tries > 0 ? <Feedback tone="warning">Notoʻgʻri tartib. Struktura formulasiga qarab qayta ter. {tries === 2 ? "Oxirgi urinish!" : ""}</Feedback> : null}
        {status === "correct" ? <Feedback tone="success">✅ Zoʻr! Endi shu strukturada OʻZ gapingni oʻylab, ovoz chiqarib ayt.</Feedback> : null}
        {status === "revealed" ? (
          <Feedback tone="error">
            Toʻgʻri gap: <b>{item.chunks.join(" ")}</b>
          </Feedback>
        ) : null}

        <div className="mt-3 flex justify-end">
          {status === "building" ? (
            <button type="button" className="btn btn-primary" disabled={pool.length > 0} onClick={check}>
              Tekshirish
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={next} autoFocus>
              Keyingi →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
