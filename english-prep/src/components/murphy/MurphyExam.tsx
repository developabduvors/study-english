"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowRight, BookMarked, RotateCcw } from "lucide-react";
import { loadMurphyQuestions, type MurphyQuestion } from "@/data/murphy/bank";
import { MURPHY_PARTS, MURPHY_UNITS, MURPHY_UNIT_COUNT, partOfUnit } from "@/data/murphy/units";
import { addMistake, recordAnswer } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { GrammarExplain } from "../grammar/GrammarExplain";
import { Feedback, GameSummary } from "../ui";
import { EMPTY_SEEN, EMPTY_STATS, MURPHY_SEEN_KEY, MURPHY_STATS_KEY, markAnswered, pickUnseen, resetSeen, type UnitStat } from "./murphy-store";

const QUESTIONS_PER_UNIT = 12;
const TOTAL_QUESTIONS = MURPHY_UNIT_COUNT * QUESTIONS_PER_UNIT;
const LENGTHS = [10, 20, 30, 50, 100] as const;
const GAP = "___";

type Scope = "unit" | "part" | "full";

interface Range {
  from: number;
  to: number;
  label: string;
}

interface Answer {
  question: MurphyQuestion;
  picked: string;
  isCorrect: boolean;
}

type Phase =
  | { kind: "setup" }
  | { kind: "quiz"; range: Range; questions: MurphyQuestion[]; index: number; answers: Answer[] }
  | { kind: "result"; range: Range; answers: Answer[] };

function rangeOf(scope: Scope, unit: number, partId: string): Range {
  if (scope === "unit") return { from: unit, to: unit, label: `Unit ${unit}: ${MURPHY_UNITS[unit]}` };
  if (scope === "part") {
    const part = MURPHY_PARTS.find((p) => p.id === partId) ?? MURPHY_PARTS[0];
    return { from: part.from, to: part.to, label: `${part.title} (Unit ${part.from}–${part.to})` };
  }
  return { from: 1, to: MURPHY_UNIT_COUNT, label: `Full exam (Unit 1–${MURPHY_UNIT_COUNT})` };
}

function GapSentence({ text, fill, tone }: { text: string; fill: string | null; tone: "neutral" | "success" | "error" }): ReactNode {
  const [before, after] = text.split(GAP);
  const toneClass = tone === "success" ? "border-success text-success" : tone === "error" ? "border-error text-error" : "border-primary/60 text-primary";
  return (
    <p className="text-lg leading-relaxed sm:text-xl">
      {before}
      <span className={`mx-1 inline-block min-w-16 border-b-2 px-1 text-center font-semibold ${toneClass}`}>{fill ?? " "}</span>
      {after}
    </p>
  );
}

function UnitStatBadge({ stat }: { stat: UnitStat | undefined }): ReactNode {
  if (!stat || stat.total === 0) return null;
  const accuracy = Math.round((stat.correct / stat.total) * 100);
  const tone = accuracy >= 85 ? "badge-success" : accuracy >= 60 ? "badge-warning" : "badge-error";
  return <span className={`badge badge-soft badge-sm ${tone}`}>{accuracy}%</span>;
}

export function MurphyExam(): ReactNode {
  const [seen] = useStored<string[]>(MURPHY_SEEN_KEY, EMPTY_SEEN);
  const [stats] = useStored<Record<string, UnitStat>>(MURPHY_STATS_KEY, EMPTY_STATS);
  const [scope, setScope] = useState<Scope>("unit");
  const [unit, setUnit] = useState(1);
  const [partId, setPartId] = useState(MURPHY_PARTS[0].id);
  const [length, setLength] = useState<number>(20);
  const [examMode, setExamMode] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "setup" });
  const [picked, setPicked] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [exhausted, setExhausted] = useState<{ range: Range; ids: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const seenSet = useMemo(() => new Set(seen), [seen]);
  const seenInUnit = seen.filter((id) => id.startsWith(`u${String(unit).padStart(3, "0")}-`)).length;

  async function start(): Promise<void> {
    const range = rangeOf(scope, unit, partId);
    setLoading(true);
    setError(null);
    setExhausted(null);
    try {
      const pool = await loadMurphyQuestions(range.from, range.to);
      const count = scope === "unit" ? QUESTIONS_PER_UNIT : length;
      const questions = pickUnseen(pool, seenSet, count);
      if (questions.length === 0) {
        setExhausted({ range, ids: pool.map((q) => q.id) });
        return;
      }
      setPicked(null);
      setPhase({ kind: "quiz", range, questions, index: 0, answers: [] });
    } catch {
      setError("Savollarni yuklab boʻlmadi. Sahifani yangilab, qayta urin.");
    } finally {
      setLoading(false);
    }
  }

  function choose(option: string): void {
    if (phase.kind !== "quiz" || picked !== null) return;
    const question = phase.questions[phase.index];
    const isCorrect = option === question.answer;
    markAnswered(question, isCorrect);
    recordAnswer("grammar", `murphy-${question.unit}`, isCorrect);
    if (!isCorrect) {
      addMistake({
        id: `murphy-${question.id}`,
        skill: "grammar",
        topic: `murphy-${question.unit}`,
        prompt: question.q,
        correct: question.answer,
        options: question.options,
        yourAnswer: option,
        noteUz: `Murphy Unit ${question.unit}: ${question.explainUz}`,
      });
    }
    const answers = [...phase.answers, { question, picked: option, isCorrect }];
    if (examMode) {
      goNext({ ...phase, answers });
      return;
    }
    setPicked(option);
    setPhase({ ...phase, answers });
  }

  function goNext(current: Extract<Phase, { kind: "quiz" }>): void {
    setPicked(null);
    const nextIndex = current.index + 1;
    if (nextIndex >= current.questions.length) {
      setPhase({ kind: "result", range: current.range, answers: current.answers });
      return;
    }
    setPhase({ ...current, index: nextIndex });
  }

  function finishEarly(): void {
    if (phase.kind !== "quiz") return;
    setPicked(null);
    setPhase({ kind: "result", range: phase.range, answers: phase.answers });
  }

  if (phase.kind === "quiz") {
    const question = phase.questions[phase.index];
    const total = phase.questions.length;
    const answered = picked !== null;
    return (
      <div className="card card-enter bg-base-100">
        <div className="card-body gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="badge badge-primary badge-soft gap-1">
              <BookMarked className="size-3.5" /> Unit {question.unit}: {MURPHY_UNITS[question.unit]}
            </span>
            <span className="text-sm text-base-content/60">
              {phase.index + 1} / {total}
            </span>
          </div>
          <progress className="progress progress-primary" value={phase.index} max={total} />
          <GapSentence text={question.q} fill={picked} tone={!answered ? "neutral" : picked === question.answer ? "success" : "error"} />

          <div className="grid gap-2 sm:grid-cols-2">
            {question.options.map((option, i) => {
              const state = !answered ? "btn-outline" : option === question.answer ? "btn-success" : option === picked ? "btn-error" : "btn-ghost opacity-60";
              return (
                <button key={option} type="button" className={`btn h-auto min-h-12 justify-start py-2 text-left normal-case ${state}`} onClick={() => choose(option)} disabled={answered}>
                  <span className="font-mono text-xs opacity-60">{String.fromCharCode(65 + i)}</span> {option}
                </button>
              );
            })}
          </div>

          {answered ? (
            <Feedback tone={picked === question.answer ? "success" : "error"}>
              {picked === question.answer ? (
                <b>Toʻgʻri! </b>
              ) : (
                <b>
                  Notoʻgʻri. Toʻgʻri javob: <span className="underline">{question.answer}</span>.{" "}
                </b>
              )}
              {question.explainUz}
            </Feedback>
          ) : null}
          {answered ? (
            <GrammarExplain
              id={question.id}
              sentence={question.q}
              options={question.options}
              answer={question.answer}
              picked={picked}
              hintUz={question.explainUz}
              topic={`Murphy Unit ${question.unit}: ${MURPHY_UNITS[question.unit]}`}
            />
          ) : null}

          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={finishEarly}>
              Yakunlash
            </button>
            {answered ? (
              <button type="button" className="btn btn-primary" onClick={() => goNext(phase)} autoFocus>
                {phase.index + 1 >= total ? "Natijani koʻrish" : "Keyingisi"} <ArrowRight className="size-4" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (phase.kind === "result") {
    const correct = phase.answers.filter((a) => a.isCorrect).length;
    const wrong = phase.answers.filter((a) => !a.isCorrect);
    return (
      <GameSummary score={correct * 10} correct={correct} total={phase.answers.length} onRestart={() => setPhase({ kind: "setup" })}>
        <p className="text-sm text-base-content/70">{phase.range.label}</p>
        {wrong.length > 0 ? (
          <div className="mt-3 w-full max-w-2xl space-y-2 text-left">
            <h3 className="font-bold">Xatolar ({wrong.length}) — ular “Xatolar daftari”ga ham qoʻshildi</h3>
            {wrong.map(({ question, picked: yours }) => (
              <div key={question.id} className="rounded-box border border-base-300 p-3 text-sm">
                <p className="text-xs text-base-content/50">Unit {question.unit}: {MURPHY_UNITS[question.unit]}</p>
                <p className="mt-1">{question.q.replace(GAP, `[${question.answer}]`)}</p>
                <p className="mt-1">
                  <span className="text-error line-through">{yours}</span> → <span className="font-semibold text-success">{question.answer}</span>
                </p>
                <p className="mt-1 text-base-content/70">{question.explainUz}</p>
              </div>
            ))}
          </div>
        ) : null}
      </GameSummary>
    );
  }

  const unitPart = partOfUnit(unit);
  return (
    <div className="space-y-4">
      <div className="card card-enter bg-base-100">
        <div className="card-body gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="card-title">Test tanlash</h2>
            <span className="badge badge-soft badge-lg">
              Ishlangan: {seen.length} / {TOTAL_QUESTIONS}
            </span>
          </div>
          <progress className="progress progress-primary" value={seen.length} max={TOTAL_QUESTIONS} />

          <div role="tablist" className="tabs tabs-box w-fit">
            {(
              [
                ["unit", "Unit boʻyicha"],
                ["part", "Boʻlim boʻyicha"],
                ["full", "Full exam (1–145)"],
              ] as const
            ).map(([key, label]) => (
              <button key={key} type="button" role="tab" className={`tab ${scope === key ? "tab-active" : ""}`} onClick={() => setScope(key)}>
                {label}
              </button>
            ))}
          </div>

          {scope === "unit" ? (
            <label className="form-control w-full">
              <span className="mb-1 block text-sm font-medium">Unit</span>
              <select className="select w-full" value={unit} onChange={(e) => setUnit(Number(e.target.value))}>
                {MURPHY_PARTS.map((part) => (
                  <optgroup key={part.id} label={part.title}>
                    {Array.from({ length: part.to - part.from + 1 }, (_, i) => part.from + i).map((n) => (
                      <option key={n} value={n}>
                        {n}. {MURPHY_UNITS[n]}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <span className="mt-1 flex items-center gap-2 text-xs text-base-content/60">
                {unitPart?.title} · bu unitda ishlangan: {seenInUnit} / {QUESTIONS_PER_UNIT} <UnitStatBadge stat={stats[String(unit)]} />
              </span>
            </label>
          ) : null}

          {scope === "part" ? (
            <label className="form-control w-full">
              <span className="mb-1 block text-sm font-medium">Boʻlim</span>
              <select className="select w-full" value={partId} onChange={(e) => setPartId(e.target.value)}>
                {MURPHY_PARTS.map((part) => (
                  <option key={part.id} value={part.id}>
                    {part.title} (Unit {part.from}–{part.to})
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {scope !== "unit" ? (
            <div>
              <span className="mb-1 block text-sm font-medium">Savollar soni</span>
              <div className="join">
                {LENGTHS.map((n) => (
                  <button key={n} type="button" className={`btn join-item btn-sm ${length === n ? "btn-primary" : ""}`} onClick={() => setLength(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <label className="label cursor-pointer justify-start gap-3">
            <input type="checkbox" className="toggle toggle-primary" checked={examMode} onChange={(e) => setExamMode(e.target.checked)} />
            <span className="text-sm">Imtihon rejimi — javoblar har savoldan keyin emas, oxirida koʻrsatiladi</span>
          </label>

          <p className="text-sm text-base-content/60">Bir marta ishlangan savol qaytib chiqmaydi. Tanlangan joyda savol tugasa, shu yerni qaytadan boshlash mumkin.</p>

          <div>
            <button type="button" className="btn btn-primary" onClick={() => void start()} disabled={loading}>
              {loading ? <span className="loading loading-spinner loading-sm" /> : null} Testni boshlash
            </button>
          </div>

          {error ? <Feedback tone="error">{error}</Feedback> : null}
          {exhausted ? (
            <Feedback tone="info">
              <p>
                <b>{exhausted.range.label}</b> — bu yerdagi hamma savollarni ishlab boʻlding 🎉
              </p>
              <button
                type="button"
                className="btn btn-sm btn-outline mt-2"
                onClick={() => {
                  resetSeen(exhausted.ids);
                  setExhausted(null);
                }}
              >
                <RotateCcw className="size-4" /> Shu qismni qaytadan boshlash
              </button>
            </Feedback>
          ) : null}
        </div>
      </div>

      <UnitGrid stats={stats} seen={seen} onPick={(n) => {
        setScope("unit");
        setUnit(n);
      }} />
    </div>
  );
}

function UnitGrid({ stats, seen, onPick }: { stats: Record<string, UnitStat>; seen: string[]; onPick: (unit: number) => void }): ReactNode {
  const doneByUnit = useMemo(() => {
    const counts = new Map<number, number>();
    for (const id of seen) {
      const unit = Number(id.slice(1, 4));
      counts.set(unit, (counts.get(unit) ?? 0) + 1);
    }
    return counts;
  }, [seen]);

  return (
    <div className="card bg-base-100">
      <div className="card-body gap-3">
        <h2 className="card-title text-lg">Unitlar xaritasi</h2>
        <p className="text-sm text-base-content/60">Rang — aniqlik: yashil ≥85%, sariq ≥60%, qizil — takrorlash kerak. Unitni bossang, oʻsha unit tanlanadi.</p>
        {MURPHY_PARTS.map((part) => (
          <div key={part.id}>
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-base-content/40">{part.title}</p>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: part.to - part.from + 1 }, (_, i) => part.from + i).map((n) => {
                const stat = stats[String(n)];
                const accuracy = stat && stat.total > 0 ? stat.correct / stat.total : null;
                const tone =
                  accuracy === null ? "btn-ghost bg-base-200" : accuracy >= 0.85 ? "btn-success btn-soft" : accuracy >= 0.6 ? "btn-warning btn-soft" : "btn-error btn-soft";
                const done = doneByUnit.get(n) ?? 0;
                return (
                  <button
                    key={n}
                    type="button"
                    className={`btn btn-xs h-8 w-11 font-mono ${tone}`}
                    title={`Unit ${n}: ${MURPHY_UNITS[n]} — ${done}/${QUESTIONS_PER_UNIT}`}
                    onClick={() => {
                      onPick(n);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
