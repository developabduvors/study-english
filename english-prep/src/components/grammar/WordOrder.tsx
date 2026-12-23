"use client";

import { useState, type ReactNode } from "react";
import { GRAMMAR_TOPICS, ORDER_ITEMS, type GrammarTopic, type OrderItem } from "@/data/grammar";
import { addMistake, recordAnswer } from "@/lib/progress";
import { shuffle } from "@/lib/text";
import { Feedback, GameSummary } from "../ui";

const POINTS_FIRST = 10;
const POINTS_LATER = 4;

interface Chip {
  id: number;
  word: string;
}

/** Lower-case the first word so capitalisation doesn't give the answer away. */
function chipText(word: string, index: number): string {
  if (index !== 0 || word === "I") return word;
  return word.charAt(0).toLowerCase() + word.slice(1);
}

function makeChips(item: OrderItem): Chip[] {
  return shuffle(item.words.map((word, id) => ({ id, word: chipText(word, id) })));
}

export function WordOrder({ topic }: { topic: GrammarTopic | "all" }): ReactNode {
  const [queue, setQueue] = useState<OrderItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [pool, setPool] = useState<Chip[]>([]);
  const [placed, setPlaced] = useState<Chip[]>([]);
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<"building" | "correct" | "revealed">("building");
  const [lockedCount, setLockedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [perfect, setPerfect] = useState(0);
  const [finished, setFinished] = useState(false);

  function loadItem(item: OrderItem): void {
    setPool(makeChips(item));
    setPlaced([]);
    setTries(0);
    setStatus("building");
    setLockedCount(0);
  }

  function start(): void {
    const items = shuffle(ORDER_ITEMS.filter((it) => topic === "all" || it.topic === topic)).slice(0, 8);
    const list = items.length > 0 ? items : shuffle(ORDER_ITEMS).slice(0, 8);
    setQueue(list);
    setIndex(0);
    setScore(0);
    setPerfect(0);
    setFinished(false);
    loadItem(list[0]);
  }

  if (!queue) {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🧩 Word Order</h2>
          <p>
            Soʻzlarni toʻgʻri tartibda ter. Savol gaplarda yordamchi feʼl (do/does/did/have/is) qayerda turishiga eʼtibor ber —
            gapirishda ham shu xato koʻp boʻladi.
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

  function place(chip: Chip): void {
    if (status !== "building") return;
    setPool((p) => p.filter((c) => c.id !== chip.id));
    setPlaced((p) => [...p, chip]);
  }

  function unplace(chip: Chip, position: number): void {
    if (status !== "building" || position < lockedCount) return;
    setPlaced((p) => p.filter((c) => c.id !== chip.id));
    setPool((p) => [...p, chip]);
  }

  function check(): void {
    const isCorrect = placed.every((chip, i) => chip.word.toLowerCase() === item.words[i].toLowerCase());
    if (isCorrect) {
      setScore((s) => s + (tries === 0 ? POINTS_FIRST : POINTS_LATER));
      if (tries === 0) setPerfect((p) => p + 1);
      recordAnswer("grammar", item.topic, tries === 0);
      setStatus("correct");
      return;
    }
    if (tries === 0) {
      addMistake({
        id: `gord-${item.id}`,
        skill: "grammar",
        topic: item.topic,
        prompt: `Tartibga sol: ${shuffle(item.words).join(" / ")} (${item.uz})`,
        correct: `${item.words.join(" ")}${item.end}`,
        yourAnswer: placed.map((c) => c.word).join(" "),
        noteUz: GRAMMAR_TOPICS[item.topic].ruleUz,
      });
    }
    const nextTries = tries + 1;
    setTries(nextTries);
    if (nextTries >= 3) {
      recordAnswer("grammar", item.topic, false);
      setStatus("revealed");
      return;
    }
    // Hint: keep the correctly placed beginning, return the rest to the pool.
    let prefix = 0;
    while (prefix < placed.length && placed[prefix].word.toLowerCase() === item.words[prefix].toLowerCase()) prefix += 1;
    const keep = Math.max(prefix, nextTries === 2 ? 1 : 0);
    if (keep > prefix) {
      // Second hint: lock the correct first word even if the learner had it wrong.
      const all = [...placed, ...pool];
      const firstChip = all.find((c) => c.id === 0) ?? all[0];
      setPlaced([firstChip]);
      setPool(shuffle(all.filter((c) => c.id !== firstChip.id)));
      setLockedCount(1);
      return;
    }
    setPlaced(placed.slice(0, prefix));
    setPool(shuffle([...pool, ...placed.slice(prefix)]));
    setLockedCount(prefix);
  }

  function next(): void {
    if (!queue || index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    loadItem(queue[index + 1]);
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body">
        <div className="flex items-center justify-between">
          <span className="badge badge-outline">
            {index + 1} / {queue.length}
          </span>
          <span className="badge badge-lg badge-primary">⭐ {score}</span>
        </div>
        <p className="mt-2 text-base-content/70">🇺🇿 {item.uz}</p>

        <div className="my-4 flex min-h-16 flex-wrap items-center gap-2 rounded-box border-2 border-dashed border-base-300 p-3">
          {placed.length === 0 ? <span className="text-base-content/40">Soʻzlarni shu yerga bos…</span> : null}
          {placed.map((chip, position) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => unplace(chip, position)}
              className={`btn ${position < lockedCount ? "btn-success" : "btn-primary"} normal-case`}
            >
              {chip.word}
            </button>
          ))}
          <span className="text-2xl font-bold">{item.end}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {pool.map((chip) => (
            <button key={chip.id} type="button" onClick={() => place(chip)} className="btn btn-outline normal-case">
              {chip.word}
            </button>
          ))}
        </div>

        {status === "building" && tries > 0 ? (
          <Feedback tone="warning">
            Hali toʻgʻri emas. {lockedCount > 0 ? `Yashil soʻzlar toʻgʻri joyda — qolganini qayta ter.` : "Boshidanoq xato — birinchi soʻzni oʻyla."}{" "}
            {tries === 2 ? "Oxirgi urinish!" : GRAMMAR_TOPICS[item.topic].formula}
          </Feedback>
        ) : null}
        {status === "correct" ? <Feedback tone="success">✅ Toʻgʻri! Endi bu gapni ovoz chiqarib 2 marta ayt.</Feedback> : null}
        {status === "revealed" ? (
          <Feedback tone="error">
            ❌ Toʻgʻri tartib: <b>{`${item.words.join(" ")}${item.end}`}</b>
          </Feedback>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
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
