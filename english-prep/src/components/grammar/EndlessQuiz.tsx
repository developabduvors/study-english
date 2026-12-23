"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Infinity as InfinityIcon, RefreshCw } from "lucide-react";
import { GRAMMAR_TOPICS, GRAMMAR_TOPIC_IDS, type GrammarTopic } from "@/data/grammar";
import { AiError, ai } from "@/lib/ai/client";
import { CEFR_LEVELS, type CefrLevel, type QuizItem } from "@/lib/ai/schemas";
import { usePools } from "@/lib/bank";
import { addMistake, recordAnswer } from "@/lib/progress";
import { readStored, useStored, writeStored } from "@/lib/storage";
import { shuffle } from "@/lib/text";
import { Feedback } from "../ui";
import { GrammarExplain } from "./GrammarExplain";

/** Topics taken from the teacher's files in the group chat. */
const TEACHER_TOPICS = [
  "Blue Murphy 112–119: although, in case, unless, as, like, for/during/while, by/until",
  "Conditionals: zero, first, second, third, mixed",
  "Modal verbs: can, could, must, have to, should",
  "Present perfect vs past simple",
  "Quantifiers: some, any, much, many, a few, a little",
  "Comparatives, superlatives and as … as",
  "Prepositions of time and place: in, on, at",
  "Relative clauses: who, which, where, whose",
];

const SEEN_KEY = "ep.quizSeen.v1";
const EMPTY_SEEN: string[] = [];
const MAX_SEEN = 3000;
const BATCH = 8;
const REFILL_WHEN_LEFT = 3;
const AVOID_RECENT = 35;
const MAX_EMPTY_BATCHES = 2;

type TopicChoice = GrammarTopic | "all" | "custom";

interface Config {
  label: string;
  topic?: GrammarTopic;
  customTopic?: string;
  level: CefrLevel;
  /** Progress/mistake topic id: a known grammar topic, or "custom". */
  statsTopic: string;
}

interface Question extends QuizItem {
  id: string;
}

function normalise(sentence: string): string {
  return sentence.trim().toLowerCase().replace(/\s+/g, " ");
}

function markSeen(sentence: string): void {
  writeStored<string[]>(SEEN_KEY, EMPTY_SEEN, (prev) => [...prev.filter((s) => s !== normalise(sentence)), normalise(sentence)].slice(-MAX_SEEN));
}

function toQuestions(items: QuizItem[]): Question[] {
  return items.map((item) => ({ ...item, options: shuffle(item.options), id: `quiz-${normalise(item.sentence).slice(0, 60)}` }));
}

export function EndlessQuiz(): ReactNode {
  const pools = usePools();
  const [seen] = useStored<string[]>(SEEN_KEY, EMPTY_SEEN);
  const [choice, setChoice] = useState<TopicChoice>("custom");
  const [customText, setCustomText] = useState(TEACHER_TOPICS[0]);
  const [level, setLevel] = useState<CefrLevel>("A2");

  const [config, setConfig] = useState<Config | null>(null);
  const [current, setCurrent] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ tone: "error" | "warning" | "info"; text: string } | null>(null);
  const [stats, setStats] = useState({ done: 0, correct: 0 });

  // Refs hold the live queue so async refills never work on a stale copy.
  const queue = useRef<Question[]>([]);
  const fetching = useRef(false);
  const emptyBatches = useRef(0);

  /** Built-in and earlier AI questions as a last resort when the AI and the server bank both fail. */
  function localFallback(cfg: Config): Question[] {
    const known = new Set(readStored<string[]>(SEEN_KEY, EMPTY_SEEN));
    return toQuestions(
      pools.grammar
        .filter((g) => (cfg.topic ? g.topic === cfg.topic : true) && !known.has(normalise(g.sentence)))
        .slice(0, BATCH)
        .map(({ sentence, options, answer, explainUz }) => ({ sentence, options, answer, explainUz })),
    );
  }

  async function refill(cfg: Config): Promise<void> {
    if (fetching.current || emptyBatches.current >= MAX_EMPTY_BATCHES) return;
    fetching.current = true;
    setLoading(true);
    const known = readStored<string[]>(SEEN_KEY, EMPTY_SEEN);
    const avoid = [...known.slice(-AVOID_RECENT), ...queue.current.map((q) => q.sentence)].slice(-40);
    try {
      const result = await ai.quiz({ topic: cfg.topic, customTopic: cfg.customTopic, level: cfg.level, count: BATCH, avoid });
      const skip = new Set([...known, ...queue.current.map((q) => normalise(q.sentence))]);
      const fresh = toQuestions(result.data.filter((item) => !skip.has(normalise(item.sentence))));
      emptyBatches.current = fresh.length === 0 ? emptyBatches.current + 1 : 0;
      queue.current = [...queue.current, ...fresh];
      if (result.fromBank) setNotice({ tone: "warning", text: "AI limiti tugagan — savollar saqlangan bankdan kelyapti (ular ham takrorlanmaydi)." });
      else if (emptyBatches.current >= MAX_EMPTY_BATCHES) setNotice({ tone: "info", text: "Bu mavzudagi yangi savollar tugadi. Mavzuni yoki darajani almashtir." });
    } catch (error) {
      const fallback = localFallback(cfg);
      queue.current = [...queue.current, ...fallback];
      const reason = error instanceof AiError ? error.message : "AI javob bermadi.";
      setNotice({
        tone: fallback.length > 0 ? "warning" : "error",
        text: fallback.length > 0 ? `${reason} Hozircha ilovadagi savollardan beryapman.` : `${reason} “Qayta urinish”ni bos.`,
      });
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }

  async function advance(cfg: Config): Promise<void> {
    setPicked(null);
    if (queue.current.length === 0) await refill(cfg);
    const [next, ...rest] = queue.current;
    queue.current = rest;
    setCurrent(next ?? null);
    if (rest.length < REFILL_WHEN_LEFT) void refill(cfg);
  }

  function start(): void {
    const custom = customText.trim();
    if (choice === "custom" && custom.length < 2) {
      setNotice({ tone: "error", text: "Mavzuni yoz (masalan: Present perfect yoki Blue Murphy 112–119)." });
      return;
    }
    const cfg: Config =
      choice === "custom"
        ? { label: custom, customTopic: custom.slice(0, 120), level, statsTopic: "custom" }
        : choice === "all"
          ? { label: "Aralash grammatika", level, statsTopic: "custom" }
          : { label: GRAMMAR_TOPICS[choice].title, topic: choice, level, statsTopic: choice };
    queue.current = [];
    emptyBatches.current = 0;
    setNotice(null);
    setStats({ done: 0, correct: 0 });
    setCurrent(null);
    setConfig(cfg);
    void advance(cfg);
  }

  function answer(option: string): void {
    if (!current || picked) return;
    const isCorrect = option === current.answer;
    setPicked(option);
    setStats((s) => ({ done: s.done + 1, correct: s.correct + (isCorrect ? 1 : 0) }));
    markSeen(current.sentence);
    recordAnswer("grammar", config?.statsTopic ?? "custom", isCorrect);
    if (!isCorrect) {
      addMistake({
        id: current.id,
        skill: "grammar",
        topic: config?.statsTopic ?? "custom",
        prompt: current.sentence,
        correct: current.answer,
        options: current.options,
        yourAnswer: option,
        noteUz: current.explainUz,
      });
    }
  }

  // Keyboard: 1–4 to answer, Enter for the next question (clicks the on-screen buttons).
  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < 4) document.querySelector<HTMLButtonElement>(`[data-quiz-option="${index}"]`)?.click();
      const next = document.querySelector<HTMLButtonElement>("[data-quiz-next]");
      if (event.key === "Enter" && next && document.activeElement !== next) {
        event.preventDefault();
        next.click();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [before, after] = current ? current.sentence.split("___") : ["", ""];

  return (
    <div className="space-y-4">
      <div className="card bg-base-100">
        <div className="card-body gap-3 p-4">
          <div className="flex items-center gap-2">
            <InfinityIcon className="size-5 text-primary" />
            <h3 className="font-bold">Cheksiz test — istalgan mavzu, savollar takrorlanmaydi</h3>
          </div>
          <div className="grid gap-2 md:grid-cols-[1fr_auto_auto]">
            <select className="select select-bordered w-full" value={choice} onChange={(e) => setChoice(e.target.value as TopicChoice)} aria-label="Mavzu turi">
              <option value="custom">✍️ Oʻzim yozaman / ustoz mavzusi</option>
              <option value="all">Aralash grammatika</option>
              {GRAMMAR_TOPIC_IDS.map((id) => (
                <option key={id} value={id}>
                  {GRAMMAR_TOPICS[id].title}
                </option>
              ))}
            </select>
            <select className="select select-bordered" value={level} onChange={(e) => setLevel(e.target.value as CefrLevel)} aria-label="Daraja">
              {CEFR_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-primary" onClick={start}>
              {config ? "Yangi mavzu bilan boshlash" : "Boshlash"}
            </button>
          </div>
          {choice === "custom" ? (
            <div className="space-y-2">
              <input
                id="quiz-custom-topic"
                className="input input-bordered w-full"
                value={customText}
                maxLength={120}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Masalan: Blue Murphy 112–119 yoki Present perfect"
                aria-label="Mavzu"
              />
              <div className="flex flex-wrap gap-1.5">
                {TEACHER_TOPICS.map((t) => (
                  <button key={t} type="button" className={`btn btn-xs ${customText === t ? "btn-primary" : "btn-outline"}`} onClick={() => setCustomText(t)}>
                    {t.split(":")[0]}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <p className="text-xs text-base-content/60">
            Yechgan savollaring eslab qolinadi ({seen.length} ta) va qayta chiqmaydi. Keyingi savollar sen yechayotganingda orqada tayyorlanadi.
          </p>
        </div>
      </div>

      {notice ? <Feedback tone={notice.tone}>{notice.text}</Feedback> : null}

      {config ? (
        <div className="card bg-base-100">
          <div className="card-body gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-base-content/70">
              <span className="badge badge-soft badge-primary max-w-full truncate">
                {config.label} · {config.level}
              </span>
              <span className="tabular-nums">
                {stats.done} ta yechildi · {stats.correct} ta toʻgʻri{stats.done > 0 ? ` (${Math.round((stats.correct / stats.done) * 100)}%)` : ""}
                {loading ? " · yangilari tayyorlanmoqda…" : ""}
              </span>
            </div>

            {current ? (
              <>
                <p className="text-xl font-semibold leading-relaxed">
                  {before}
                  <span className={`mx-1 inline-block min-w-16 border-b-2 px-1 text-center ${picked ? (picked === current.answer ? "border-success text-success" : "border-error text-error") : "border-primary"}`}>
                    {picked ? current.answer : " "}
                  </span>
                  {after}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {current.options.map((option, i) => {
                    const state = !picked ? "" : option === current.answer ? "btn-success" : option === picked ? "btn-error" : "btn-ghost opacity-60";
                    return (
                      <button
                        key={option}
                        type="button"
                        data-quiz-option={i}
                        className={`btn h-auto min-h-12 justify-start py-2 text-left text-base normal-case ${state || "btn-outline"}`}
                        disabled={Boolean(picked) && option !== current.answer && option !== picked}
                        onClick={() => answer(option)}
                      >
                        <kbd className="kbd kbd-sm">{i + 1}</kbd> {option}
                      </button>
                    );
                  })}
                </div>
                {picked ? (
                  <>
                    <Feedback tone={picked === current.answer ? "success" : "error"}>
                      <b>{picked === current.answer ? "Toʻgʻri!" : `Notoʻgʻri. Toʻgʻri javob: ${current.answer}.`}</b> {current.explainUz}
                    </Feedback>
                    <GrammarExplain
                      id={current.id}
                      sentence={current.sentence}
                      options={current.options}
                      answer={current.answer}
                      picked={picked}
                      hintUz={current.explainUz}
                      topic={config?.topic ? GRAMMAR_TOPICS[config.topic].title : config?.label}
                      rule={config?.topic ? GRAMMAR_TOPICS[config.topic] : undefined}
                    />
                    <button type="button" data-quiz-next className="btn btn-primary w-fit" onClick={() => void advance(config)}>
                      Keyingi savol (Enter)
                    </button>
                  </>
                ) : null}
              </>
            ) : loading ? (
              <div className="flex items-center gap-3 py-6 text-base-content/70">
                <span className="loading loading-spinner" /> AI yangi savollar yozmoqda…
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-outline w-fit gap-2"
                onClick={() => {
                  emptyBatches.current = 0;
                  void advance(config);
                }}
              >
                <RefreshCw className="size-4" /> Qayta urinish
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
