"use client";

import { useCallback, useState, type ReactNode } from "react";
import { BookOpenText, Brain, Headphones, Library, Sparkles } from "lucide-react";
import { GRAMMAR_TOPIC_IDS, type ChoiceItem, type GrammarTopic } from "@/data/grammar";
import type { FormTask } from "@/data/listening";
import type { ReadingPassage } from "@/data/reading";
import { ai, useAiStatus } from "@/lib/ai/client";
import { toBank, usePools, type Pools } from "@/lib/bank";
import { EMPTY_MOCKS, MOCKS_KEY, type MockResult } from "@/lib/mocks";
import { EMPTY_PROGRESS, PROGRESS_KEY, addMistake, percent, recordAnswer, type Progress } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { shuffle } from "@/lib/text";
import { Countdown } from "../Countdown";
import { FormTaskView } from "../listening/FormTaskView";
import { PassageView } from "../reading/PassageView";

const GRAMMAR_COUNT = 15;
const GRAMMAR_SECONDS = 8 * 60;
const PASS_PERCENT = 60;
/** Material from this many previous mocks is avoided when building a new paper. */
const RECENT_MOCKS = 3;
const WEAK_TOPIC_LIMIT = 5;

type Stage = "intro" | "building" | "listening" | "reading" | "grammar" | "results";

interface Score {
  correct: number;
  total: number;
}

interface Paper {
  form: FormTask;
  passage: ReadingPassage;
  grammar: ChoiceItem[];
  source: "ai" | "bank";
}

function pct(score: Score | null): number {
  if (!score || score.total === 0) return 0;
  return Math.round((score.correct / score.total) * 100);
}

/** Prefers items not used in recent mocks; falls back to anything when the pool is exhausted. */
function freshFirst<T extends { id: string }>(items: T[], used: Set<string>): T[] {
  const fresh = shuffle(items.filter((i) => !used.has(i.id)));
  return fresh.length > 0 ? fresh : shuffle(items);
}

function weakTopics(progress: Progress): GrammarTopic[] {
  return GRAMMAR_TOPIC_IDS.filter((t) => (progress.topics[t]?.total ?? 0) >= 3)
    .sort((a, b) => percent(progress.topics[a]) - percent(progress.topics[b]))
    .slice(0, WEAK_TOPIC_LIMIT);
}

/** Half of the bank paper comes from weak topics, the rest is mixed. */
function bankGrammar(pools: Pools, used: Set<string>, weak: GrammarTopic[]): ChoiceItem[] {
  const ordered = freshFirst(pools.grammar, used);
  const fromWeak = ordered.filter((i) => weak.includes(i.topic)).slice(0, Math.ceil(GRAMMAR_COUNT / 2));
  const rest = ordered.filter((i) => !fromWeak.includes(i)).slice(0, GRAMMAR_COUNT - fromWeak.length);
  return shuffle([...fromWeak, ...rest]);
}

export function MockExam(): ReactNode {
  const status = useAiStatus();
  const pools = usePools();
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [mocks, setMocks] = useStored<MockResult[]>(MOCKS_KEY, EMPTY_MOCKS);
  const [stage, setStage] = useState<Stage>("intro");
  const [paper, setPaper] = useState<Paper | null>(null);
  const [buildNote, setBuildNote] = useState("");
  const [listening, setListening] = useState<Score | null>(null);
  const [reading, setReading] = useState<Score | null>(null);
  const [grammar, setGrammar] = useState<Score | null>(null);

  function begin(next: Paper): void {
    setPaper({ ...next, grammar: next.grammar.map((item) => ({ ...item, options: shuffle(item.options) })) });
    setListening(null);
    setReading(null);
    setGrammar(null);
    setStage("listening");
  }

  function usedRecently(): Set<string> {
    return new Set(mocks.slice(-RECENT_MOCKS).flatMap((m) => m.usedIds ?? []));
  }

  function startFromBank(): void {
    const used = usedRecently();
    begin({
      form: freshFirst(pools.listening, used)[0],
      passage: freshFirst(pools.reading, used)[0],
      grammar: bankGrammar(pools, used, weakTopics(progress)),
      source: "bank",
    });
  }

  async function startWithAi(): Promise<void> {
    setStage("building");
    setBuildNote("");
    const used = usedRecently();
    const weak = weakTopics(progress);
    const [grammarResult, readingResult, listeningResult] = await Promise.allSettled([
      ai.grammar({ count: GRAMMAR_COUNT, weakTopics: weak.length > 0 ? weak : undefined, avoid: pools.grammar.slice(0, 30).map((g) => g.sentence) }),
      ai.reading({ avoid: pools.reading.map((p) => p.title) }),
      ai.listening({ avoid: pools.listening.map((f) => f.title) }),
    ]);

    const failed: string[] = [];
    let grammarItems = bankGrammar(pools, used, weak);
    if (grammarResult.status === "fulfilled" && grammarResult.value.length >= GRAMMAR_COUNT / 2) {
      const fresh = toBank.grammar(grammarResult.value);
      grammarItems = [...fresh, ...grammarItems].slice(0, GRAMMAR_COUNT);
    } else failed.push("grammar");

    let passage = freshFirst(pools.reading, used)[0];
    if (readingResult.status === "fulfilled") passage = toBank.reading(readingResult.value);
    else failed.push("reading");

    let form = freshFirst(pools.listening, used)[0];
    if (listeningResult.status === "fulfilled") form = toBank.listening(listeningResult.value);
    else failed.push("listening");

    if (failed.length > 0) setBuildNote(`AI ${failed.join(", ")} qismini yoza olmadi — u qismlar bankdan olindi.`);
    begin({ form, passage, grammar: grammarItems, source: failed.length === 3 ? "bank" : "ai" });
  }

  const onListening = useCallback((correct: number, total: number) => setListening({ correct, total }), []);
  const onReading = useCallback((correct: number, total: number) => setReading({ correct, total }), []);

  const onGrammar = useCallback(
    (score: Score) => {
      setGrammar(score);
      setStage("results");
      const l = pct(listening);
      const r = pct(reading);
      const g = pct(score);
      const usedIds = paper ? [paper.form.id, paper.passage.id, ...paper.grammar.map((i) => i.id)] : [];
      setMocks((prev) => [...prev, { date: new Date().toISOString().slice(0, 10), listening: l, reading: r, grammar: g, total: Math.round((l + r + g) / 3), usedIds }]);
    },
    [listening, paper, reading, setMocks],
  );

  if (stage === "building") {
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body items-center py-12 text-center">
          <span className="loading loading-dots loading-lg text-primary" />
          <h2 className="mt-2 text-xl font-bold">AI yangi variant tuzmoqda…</h2>
          <p className="text-sm text-base-content/60">Grammar savollari (zaif mavzularingga urgʻu bilan), yangi matn va yangi dialog. 20–40 soniya.</p>
        </div>
      </div>
    );
  }

  if (stage === "intro" || !paper) {
    const parts = [
      { icon: Headphones, title: "Listening", text: "Forma toʻldirish — 1 marta eshitish", tile: "bg-sky-500/12 text-sky-600" },
      { icon: BookOpenText, title: "Reading", text: "1 matn, 8 savol, ~13 daqiqa", tile: "bg-emerald-500/12 text-emerald-600" },
      { icon: Brain, title: "Grammar", text: `${GRAMMAR_COUNT} savol, ${GRAMMAR_SECONDS / 60} daqiqa`, tile: "bg-violet-500/12 text-violet-600" },
    ];
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body gap-4">
          <p>Haqiqiy imtihon kabi: hint yoʻq, audio 1 marta, vaqt cheklangan. Javoblar faqat oxirida koʻrsatiladi. Har safar <b>boshqa variant</b> chiqadi.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {parts.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="flex items-center gap-3 rounded-xl border border-base-300 p-3">
                  <span className={`grid size-10 place-items-center rounded-lg ${p.tile}`}>
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-bold">{p.title}</span>
                    <span className="block text-xs text-base-content/60">{p.text}</span>
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-sm text-base-content/60">Quloqchin tayyorla, telefonni chetga qoʻy, 30 daqiqa ajrat. Topshirilgan mocklar: {mocks.length}.</p>
          <div className="flex flex-wrap gap-2">
            {status?.provider ? (
              <button type="button" className="btn btn-primary btn-lg gap-2" onClick={startWithAi}>
                <Sparkles className="size-5" /> AI bilan yangi variant
              </button>
            ) : null}
            <button type="button" className={`btn btn-lg gap-2 ${status?.provider ? "btn-outline" : "btn-primary"}`} onClick={startFromBank}>
              <Library className="size-5" /> Bankdan variant
            </button>
          </div>
          {!status?.provider ? (
            <p className="text-xs text-base-content/60">AI ulanmagan — variant savollar bankidan, oxirgi {RECENT_MOCKS} ta mockda chiqmagan savollardan tuziladi.</p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="steps w-full">
        <li className="step step-primary">Listening</li>
        <li className={`step ${stage !== "listening" ? "step-primary" : ""}`}>Reading</li>
        <li className={`step ${stage === "grammar" || stage === "results" ? "step-primary" : ""}`}>Grammar</li>
        <li className={`step ${stage === "results" ? "step-primary" : ""}`}>Natija</li>
      </ul>
      {buildNote ? <div className="alert alert-warning alert-soft text-sm">{buildNote}</div> : null}

      {stage === "listening" ? (
        <div className="space-y-3">
          <FormTaskView task={paper.form} maxPlays={1} rate={1} onFinish={onListening} />
          {listening ? (
            <button type="button" className="btn btn-primary" onClick={() => setStage("reading")}>
              Keyingi boʻlim: Reading →
            </button>
          ) : null}
        </div>
      ) : null}

      {stage === "reading" ? (
        <div className="space-y-3">
          <PassageView passage={paper.passage} mode="exam" onFinish={onReading} />
          {reading ? (
            <button type="button" className="btn btn-primary" onClick={() => setStage("grammar")}>
              Keyingi boʻlim: Grammar →
            </button>
          ) : null}
        </div>
      ) : null}

      {stage === "grammar" ? <MockGrammar items={paper.grammar} onFinish={onGrammar} /> : null}

      {stage === "results" ? <Results listening={listening} reading={reading} grammar={grammar} onRestart={() => setStage("intro")} /> : null}
    </div>
  );
}

function MockGrammar({ items, onFinish }: { items: ChoiceItem[]; onFinish: (score: Score) => void }): ReactNode {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const submit = useCallback(() => {
    if (submitted) return;
    setSubmitted(true);
    let correct = 0;
    items.forEach((item) => {
      const given = answers[item.id] ?? "";
      const ok = given === item.answer;
      if (ok) correct += 1;
      recordAnswer("grammar", item.topic, ok);
      if (!ok) {
        addMistake({
          id: `g-${item.id}`,
          skill: "grammar",
          topic: item.topic,
          prompt: item.sentence,
          correct: item.answer,
          options: item.options,
          yourAnswer: given || "(boʻsh)",
          noteUz: item.explainUz,
        });
      }
    });
    onFinish({ correct, total: items.length });
  }, [answers, items, onFinish, submitted]);

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <div className="flex items-center justify-between">
          <h3 className="card-title">Grammar</h3>
          <Countdown seconds={GRAMMAR_SECONDS} running={!submitted} onDone={submit} warnAt={60} />
        </div>
        {items.map((item, i) => (
          <div key={item.id} className="space-y-2 border-b border-base-300 pb-3 last:border-0">
            <p>
              <span className="mr-2 text-base-content/50">{i + 1}.</span>
              {item.sentence}
            </p>
            <div className="flex flex-wrap gap-2">
              {item.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`btn btn-sm ${answers[item.id] === option ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: option }))}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className="btn btn-primary" onClick={submit}>
          Topshirish ({Object.keys(answers).length}/{items.length})
        </button>
      </div>
    </div>
  );
}

function Results({
  listening,
  reading,
  grammar,
  onRestart,
}: {
  listening: Score | null;
  reading: Score | null;
  grammar: Score | null;
  onRestart: () => void;
}): ReactNode {
  const parts = [
    { label: "Listening", score: listening },
    { label: "Reading", score: reading },
    { label: "Grammar", score: grammar },
  ];
  const total = Math.round(parts.reduce((sum, p) => sum + pct(p.score), 0) / parts.length);
  const weakest = [...parts].sort((a, b) => pct(a.score) - pct(b.score))[0];

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body items-center text-center">
        <h2 className="text-5xl font-extrabold">{total}%</h2>
        <p className={total >= PASS_PERCENT ? "text-success" : "text-error"}>
          {total >= PASS_PERCENT
            ? "Taxminan oʻtish darajasidasan. Barqaror boʻlishi uchun yana 2–3 marta yangi variant ishla."
            : `Hozircha oʻtish uchun yetarli emas (taxminiy chegara ${PASS_PERCENT}%). Eng zaif joy: ${weakest.label}.`}
        </p>
        <div className="mt-2 grid w-full max-w-lg grid-cols-3 gap-3">
          {parts.map((p) => (
            <div key={p.label} className="rounded-xl border border-base-300 p-3">
              <p className="text-xs text-base-content/60">{p.label}</p>
              <p className="text-2xl font-extrabold">{pct(p.score)}%</p>
              <p className="text-xs text-base-content/60">
                {p.score?.correct ?? 0}/{p.score?.total ?? 0}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-base-content/70">
          Xato javoblar “Xatolar daftari”ga tushdi. Chegara foizi taxminiy — oʻquv markazingdagi haqiqiy oʻtish balini ustozingdan soʻra.
        </p>
        <button type="button" className="btn btn-primary mt-2" onClick={onRestart}>
          Yangi variant
        </button>
      </div>
    </div>
  );
}
