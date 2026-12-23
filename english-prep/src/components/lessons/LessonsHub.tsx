"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, Bot, Brain, CheckCircle2, Lightbulb, Sparkles, TriangleAlert, Volume2 } from "lucide-react";
import { CHOICE_ITEMS, GRAMMAR_TOPICS, GRAMMAR_TOPIC_IDS, type ChoiceItem, type GrammarTopic } from "@/data/grammar";
import { recommendTopic, topicStatus, type TopicStatus } from "@/lib/adaptive";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import type { Lesson } from "@/lib/ai/schemas";
import { toBank } from "@/lib/bank";
import { DEFAULT_PLANNER, PLANNER_KEY, type PlannerState } from "@/lib/planner";
import { EMPTY_MISTAKES, EMPTY_PROGRESS, MISTAKES_KEY, PROGRESS_KEY, addMistake, recordAnswer, type Mistake, type Progress } from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { useStored } from "@/lib/storage";
import { shuffle } from "@/lib/text";
import { Feedback } from "../ui";

interface CompletedLesson {
  date: string;
  correct: number;
  total: number;
}

const LESSONS_KEY = "ep.lessons.v1";
const EMPTY_LESSONS: Record<string, CompletedLesson> = {};
const MAX_MISTAKES_SENT = 8;
const OFFLINE_PRACTICE = 6;

const STATUS_STYLE: Record<TopicStatus, { label: string; className: string }> = {
  new: { label: "yangi", className: "badge-ghost" },
  learning: { label: "oʻrganilmoqda", className: "badge-info badge-soft" },
  weak: { label: "zaif", className: "badge-error badge-soft" },
  mastered: { label: "oʻzlashtirildi", className: "badge-success badge-soft" },
};

const STEPS = ["Hikoya", "Qoida", "Misollar", "Eslab qolish", "Xatolar", "Mashq", "Xulosa"] as const;

/** Shuffles answer options once, when the lesson is opened (not on every render). */
function withShuffledOptions(lesson: Lesson): Lesson {
  return { ...lesson, practice: lesson.practice.map((p) => ({ ...p, options: shuffle(p.options) })) };
}

/** Lesson built from local data when AI is not available. */
function offlineLesson(topic: GrammarTopic): Lesson {
  const info = GRAMMAR_TOPICS[topic];
  const items = shuffle(CHOICE_ITEMS.filter((c) => c.topic === topic)).slice(0, OFFLINE_PRACTICE);
  return {
    title: info.title,
    storyUz: "AI ulanmagan — bu qisqa offline dars. Toʻliq hikoyali dars uchun .env.local ga kalit qoʻy.",
    ruleUz: info.ruleUz,
    formula: info.formula,
    examples: items.slice(0, 4).map((i) => ({ en: i.sentence.replace("___", i.answer), uz: "", noteUz: i.explainUz })),
    memoryTrickUz: "Formulani 3 marta ovoz chiqarib ayt va oʻzing haqingda 3 ta gap tuz.",
    mistakes: [],
    practice: items.map(({ topic: t, sentence, options, answer, explainUz }) => ({ topic: t, sentence, options, answer, explainUz })),
    summaryUz: info.formula,
  };
}

function Practice({ items, rule, onDone }: { items: ChoiceItem[]; rule: string; onDone: (correct: number) => void }): ReactNode {
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [status, setStatus] = useState<"asking" | "correct" | "revealed">("asking");
  const [correct, setCorrect] = useState(0);
  const item = items[index];
  if (!item) return null;

  function choose(option: string): void {
    if (status !== "asking") return;
    if (option === item.answer) {
      const first = wrong.length === 0;
      if (first) setCorrect((c) => c + 1);
      recordAnswer("grammar", item.topic, first);
      setStatus("correct");
      return;
    }
    if (wrong.length === 0) {
      addMistake({ id: `lesson-${item.id}`, skill: "grammar", topic: item.topic, prompt: item.sentence, correct: item.answer, options: item.options, yourAnswer: option, noteUz: item.explainUz });
    }
    const next = [...wrong, option];
    setWrong(next);
    if (next.length >= 2) {
      recordAnswer("grammar", item.topic, false);
      setStatus("revealed");
    }
  }

  function next(): void {
    if (index + 1 >= items.length) {
      onDone(correct);
      return;
    }
    setIndex((i) => i + 1);
    setWrong([]);
    setStatus("asking");
  }

  const [before, after] = item.sentence.split("___");
  return (
    <div className="space-y-3">
      <p className="text-sm text-base-content/60">
        {index + 1} / {items.length}
      </p>
      <p className="text-center text-xl font-medium">
        {before}
        <span className="mx-1 inline-block min-w-12 border-b-4 border-primary px-2 text-primary">{status === "asking" ? "?" : item.answer}</span>
        {after}
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {item.options.map((o) => (
          <button
            key={o}
            type="button"
            disabled={wrong.includes(o)}
            onClick={() => choose(o)}
            className={`btn ${status !== "asking" && o === item.answer ? "btn-success" : wrong.includes(o) ? "btn-error btn-outline" : "btn-outline"}`}
          >
            {o}
          </button>
        ))}
      </div>
      {status === "asking" && wrong.length === 1 ? <Feedback tone="warning">Yana oʻyla. Qoidani esla: {rule}</Feedback> : null}
      {status === "correct" ? <Feedback tone="success">✅ {item.explainUz}</Feedback> : null}
      {status === "revealed" ? (
        <Feedback tone="error">
          Toʻgʻri javob: <b>{item.answer}</b>. {item.explainUz}
        </Feedback>
      ) : null}
      {status !== "asking" ? (
        <button type="button" className="btn btn-primary w-fit" onClick={next} autoFocus>
          {index + 1 >= items.length ? "Darsni yakunlash →" : "Keyingi →"}
        </button>
      ) : null}
    </div>
  );
}

function LessonView({ topic, lesson, onFinish }: { topic: GrammarTopic; lesson: Lesson; onFinish: (correct: number, total: number) => void }): ReactNode {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const practice: ChoiceItem[] = lesson.practice.map((p, i) => ({ ...p, id: `lesson-${topic}-${i}-${p.sentence.length}` }));
  const canNext = step !== 5 || score !== null;

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <h2 className="card-title text-2xl">📘 {lesson.title}</h2>
        <ul className="steps steps-horizontal w-full overflow-x-auto text-xs">
          {STEPS.map((s, i) => (
            <li key={s} className={`step ${i <= step ? "step-primary" : ""}`}>
              {s}
            </li>
          ))}
        </ul>

        {step === 0 ? (
          <div className="rounded-box bg-amber-500/10 p-5 text-lg leading-relaxed">
            <BookOpen className="mb-2 size-6 text-amber-600" />
            {lesson.storyUz}
          </div>
        ) : null}
        {step === 1 ? (
          <div className="space-y-3">
            <p className="leading-relaxed">{lesson.ruleUz}</p>
            <p className="rounded-xl bg-violet-500/10 px-4 py-3 text-center font-mono text-lg text-violet-700 dark:text-violet-300">{lesson.formula}</p>
          </div>
        ) : null}
        {step === 2 ? (
          <ul className="space-y-2">
            {lesson.examples.map((e) => (
              <li key={e.en} className="flex items-start gap-3 rounded-xl border border-base-300 p-3">
                <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => speakLines([{ text: e.en }], { rate: 0.9 })} aria-label="Eshitish">
                  <Volume2 className="size-4" />
                </button>
                <span>
                  <span className="block font-semibold">{e.en}</span>
                  {e.uz ? <span className="block text-sm text-base-content/70">{e.uz}</span> : null}
                  <span className="block text-xs text-base-content/60">💡 {e.noteUz}</span>
                </span>
              </li>
            ))}
            <p className="text-xs text-base-content/60">Har bir gapni eshitib, ovoz chiqarib takrorla.</p>
          </ul>
        ) : null}
        {step === 3 ? (
          <div className="rounded-box bg-teal-500/10 p-5 text-lg leading-relaxed">
            <Brain className="mb-2 size-6 text-teal-600" />
            {lesson.memoryTrickUz}
          </div>
        ) : null}
        {step === 4 ? (
          lesson.mistakes.length > 0 ? (
            <ul className="space-y-2">
              {lesson.mistakes.map((m) => (
                <li key={m.wrong} className="rounded-xl border border-base-300 p-3">
                  <p>
                    <span className="text-error line-through">{m.wrong}</span> → <b className="text-success">{m.right}</b>
                  </p>
                  <p className="text-sm text-base-content/70">{m.whyUz}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-base-content/60">Bu darsda alohida xatolar roʻyxati yoʻq.</p>
          )
        ) : null}
        {step === 5 ? (
          score === null ? (
            <Practice items={practice} rule={lesson.formula} onDone={setScore} />
          ) : (
            <Feedback tone={score >= practice.length * 0.8 ? "success" : "warning"}>
              Mashq natijasi: {score} / {practice.length}. {score >= practice.length * 0.8 ? "Zoʻr!" : "Xulosani oʻqib, Grammar boʻlimida shu mavzuda yana oʻyna."}
            </Feedback>
          )
        ) : null}
        {step === 6 ? (
          <div className="space-y-3">
            <div className="rounded-box bg-primary/10 p-5 leading-relaxed">
              <Lightbulb className="mb-2 size-6 text-primary" />
              {lesson.summaryUz}
            </div>
            <button type="button" className="btn btn-success gap-2" onClick={() => onFinish(score ?? 0, practice.length)}>
              <CheckCircle2 className="size-4" /> Darsni tugatdim
            </button>
          </div>
        ) : null}

        <div className="flex justify-between">
          <button type="button" className="btn btn-ghost btn-sm" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            ← Orqaga
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn btn-primary btn-sm" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
              {step === 5 && score === null ? "Avval mashqni bajar" : "Keyingi →"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function LessonsHub(): ReactNode {
  const status = useAiStatus();
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [mistakes] = useStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const [planner] = useStored<PlannerState>(PLANNER_KEY, DEFAULT_PLANNER);
  const [completed, setCompleted] = useStored<Record<string, CompletedLesson>>(LESSONS_KEY, EMPTY_LESSONS);
  const [active, setActive] = useState<{ topic: GrammarTopic; lesson: Lesson } | null>(null);
  const [loading, setLoading] = useState<GrammarTopic | null>(null);
  const [error, setError] = useState("");

  const recommended = recommendTopic(progress, planner.mode, completed);
  const statusOf = (t: GrammarTopic): TopicStatus => topicStatus(progress.topics[t]);
  const reason =
    planner.mode === "foundation"
      ? "Koʻp koʻnikmalar past — dasturni boshidan, tartib bilan oʻtamiz."
      : statusOf(recommended) === "weak"
        ? "Bu mavzuda eng koʻp xato qilyapsan."
        : "Keyingi yangi mavzu.";

  async function start(topic: GrammarTopic): Promise<void> {
    setError("");
    if (!status?.provider) {
      setActive({ topic, lesson: withShuffledOptions(offlineLesson(topic)) });
      return;
    }
    setLoading(topic);
    try {
      const recent = mistakes
        .filter((m) => m.topic === topic)
        .slice(0, MAX_MISTAKES_SENT)
        .map((m) => `${m.prompt} → learner: ${m.yourAnswer} (correct: ${m.correct})`);
      setActive({ topic, lesson: withShuffledOptions(await ai.lesson(topic, planner.mode === "foundation", recent)) });
    } catch (e) {
      setError(e instanceof AiError ? e.message : "AI xatosi");
    } finally {
      setLoading(null);
    }
  }

  function finish(correct: number, total: number): void {
    if (!active) return;
    setCompleted((prev) => ({ ...prev, [active.topic]: { date: new Date().toISOString().slice(0, 10), correct, total } }));
    // Practice questions join the grammar bank so the topic keeps coming back in games and mocks.
    if (status?.provider) toBank.grammar(active.lesson.practice);
    setActive(null);
  }

  if (active) {
    return (
      <div className="space-y-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActive(null)}>
          ← Darslar roʻyxati
        </button>
        <LessonView topic={active.topic} lesson={active.lesson} onFinish={finish} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card border-teal-500/40 bg-base-100">
        <div className="card-body gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-teal-500/15 text-teal-600">
              <Bot className="size-6" />
            </span>
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">Agent tavsiyasi</p>
              <h2 className="text-xl font-extrabold">{GRAMMAR_TOPICS[recommended].title}</h2>
              <p className="text-sm text-base-content/70">{reason}</p>
            </div>
            <button type="button" className="btn btn-primary gap-2" onClick={() => void start(recommended)} disabled={loading !== null}>
              {loading === recommended ? <span className="loading loading-spinner loading-sm" /> : <Sparkles className="size-4" />}
              {loading === recommended ? "Dars yozilmoqda (≈30–60 s)…" : "Darsni boshlash"}
            </button>
          </div>
          <p className="text-xs text-base-content/60">
            Har bir dars: hayotiy hikoya → qoida → esda qoladigan misollar → eslab qolish usuli → koʻp xatolar → mashq → xulosa.
            {status?.obsidian ? " Dars Obsidian'ga “Darslar/” papkasiga saqlanadi." : ""}
          </p>
          {error ? (
            <p className="flex items-center gap-1 text-sm text-error">
              <TriangleAlert className="size-4" /> {error}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {GRAMMAR_TOPIC_IDS.map((topic, i) => {
          const st = statusOf(topic);
          const done = completed[topic];
          const stat = progress.topics[topic];
          return (
            <button
              key={topic}
              type="button"
              onClick={() => void start(topic)}
              disabled={loading !== null}
              className={`card bg-base-100 text-left transition hover:-translate-y-0.5 ${topic === recommended ? "ring-2 ring-teal-500" : ""}`}
            >
              <div className="card-body gap-1 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-base-content/50">{i + 1}-dars</span>
                  <span className={`badge badge-sm ${STATUS_STYLE[st].className}`}>{STATUS_STYLE[st].label}</span>
                </div>
                <p className="font-bold">{GRAMMAR_TOPICS[topic].title}</p>
                <p className="text-xs text-base-content/60">
                  {stat ? `${Math.round((stat.correct / stat.total) * 100)}% · ${stat.total} javob` : "hali mashq qilinmagan"}
                  {done ? ` · ✅ dars ${done.date} (${done.correct}/${done.total})` : ""}
                </p>
                {loading === topic ? <span className="loading loading-dots loading-sm text-primary" /> : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
