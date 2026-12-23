"use client";

import { useState, type ReactNode } from "react";
import { TIEER_CHECKLIST, TIEER_MODELS, TIEER_ORDER, TIEER_PROMPTS, TIEER_STEPS, TIEER_TRAPS, type TieerKey, type TieerModel } from "@/data/warrior";
import { recordAnswer } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { countWords, pickRandom, shuffle } from "@/lib/text";
import { Feedback } from "../ui";
import { WarriorFeedback } from "./WarriorFeedback";

type Mode = "learn" | "order" | "write";

const MODES: { id: Mode; label: string }[] = [
  { id: "learn", label: "📖 Qoida va namunalar" },
  { id: "order", label: "🧩 Tartibini tikla" },
  { id: "write", label: "✍️ Oʻzing yoz" },
];

const STEP_TONE: Record<TieerKey, string> = {
  T: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  I: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  E: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  Ex: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  R: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

function StepBadge({ step }: { step: TieerKey }): ReactNode {
  return <span className={`badge badge-sm shrink-0 border-0 font-bold ${STEP_TONE[step]}`}>{step}</span>;
}

function ModelParagraph({ model }: { model: TieerModel }): ReactNode {
  return (
    <ol className="space-y-1.5">
      {TIEER_ORDER.map((key) => (
        <li key={key} className="flex gap-2 text-sm">
          <StepBadge step={key} />
          <span>{model.sentences[key]}</span>
        </li>
      ))}
    </ol>
  );
}

function Learn(): ReactNode {
  const [modelId, setModelId] = useState(TIEER_MODELS[0].id);
  const model = TIEER_MODELS.find((m) => m.id === modelId) ?? TIEER_MODELS[0];
  return (
    <div className="space-y-4">
      <p className="text-sm text-base-content/70">
        Bitta paragraf — bitta asosiy fikr — 5 qadam. Har bir body paragrafda 5–6 gap boʻlsin. Formula sababli “keyin nima yozaman?” degan vahima yoʻqoladi.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {TIEER_STEPS.map((step) => (
          <div key={step.key} className="rounded-box border border-base-300 p-4">
            <p className="flex items-center gap-2 font-bold">
              <StepBadge step={step.key} /> {step.name}
            </p>
            <p className="mt-1 text-sm">{step.jobUz}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {step.starters.map((s) => (
                <span key={s} className="badge badge-ghost h-auto py-1 font-mono text-xs">
                  {s}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-error">✗ {step.weak}</p>
            <p className="text-xs text-success">✓ {step.strong}</p>
          </div>
        ))}
        <div className="rounded-box border border-warning/40 bg-warning/5 p-4">
          <p className="font-bold">⚠️ 4 ta tuzoq</p>
          <ul className="mt-1 space-y-1 text-sm">
            {TIEER_TRAPS.map((t) => (
              <li key={t.titleUz}>
                <b>{t.titleUz}.</b> {t.fixUz}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="rounded-box bg-base-200 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Namuna paragraf:</span>
          <select className="select select-sm select-bordered" value={modelId} onChange={(e) => setModelId(e.target.value)}>
            {TIEER_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.kind}: {m.topic}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3">
          <ModelParagraph model={model} />
        </div>
      </div>
    </div>
  );
}

interface OrderRound {
  model: TieerModel;
  /** Sentence keys in the shuffled display order. */
  shuffled: TieerKey[];
}

function newRound(previous?: TieerModel): OrderRound {
  const pool = TIEER_MODELS.filter((m) => m.id !== previous?.id);
  const model = pickRandom(pool);
  let shuffled = shuffle(TIEER_ORDER);
  // Never hand out the answer already in order.
  while (shuffled.every((k, i) => k === TIEER_ORDER[i])) shuffled = shuffle(TIEER_ORDER);
  return { model, shuffled };
}

function OrderGame(): ReactNode {
  const [round, setRound] = useState<OrderRound>(() => newRound());
  const [picked, setPicked] = useState<TieerKey[]>([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const allPicked = picked.length === TIEER_ORDER.length;
  const correct = picked.every((k, i) => k === TIEER_ORDER[i]);

  function pick(key: TieerKey): void {
    if (checked || picked.includes(key)) return;
    setPicked((p) => [...p, key]);
  }

  function check(): void {
    setChecked(true);
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), total: s.total + 1 }));
    recordAnswer("writing", "tieer-order", correct);
  }

  function next(): void {
    setRound(newRound(round.model));
    setPicked([]);
    setChecked(false);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-base-content/70">
          Mavzu: <b>{round.model.topic}</b> ({round.model.kind}). Gaplarni toʻgʻri tartibda bos: T → I → E → Ex → R.
        </p>
        <span className="badge badge-primary">
          ✔ {score.right}/{score.total}
        </span>
      </div>
      <ul className="space-y-2">
        {round.shuffled.map((key) => {
          const position = picked.indexOf(key);
          const isPicked = position >= 0;
          const right = checked && TIEER_ORDER[position] === key;
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => pick(key)}
                disabled={checked || isPicked}
                className={`flex w-full items-start gap-3 rounded-box border p-3 text-left text-sm transition-colors ${
                  checked ? (right ? "border-success bg-success/10" : "border-error bg-error/10") : isPicked ? "border-primary bg-primary/10" : "border-base-300 hover:border-primary"
                }`}
              >
                <span className="badge badge-neutral shrink-0 font-mono">{isPicked ? `${position + 1} · ${TIEER_ORDER[position]}` : "?"}</span>
                <span>{round.model.sentences[key]}</span>
                {checked ? <span className="ml-auto shrink-0">{right ? "✓" : <StepBadge step={key} />}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {checked ? (
        <Feedback tone={correct ? "success" : "warning"}>
          {correct ? "Toʻgʻri! Zanjirni koʻrding: umumiy → aniq fikr → nega → misol → natija." : "Tartib boshqacha. Qizil gapning toʻgʻri qadami oʻng tomonda koʻrsatilgan."}
        </Feedback>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {!checked ? (
          <>
            <button type="button" className="btn btn-primary" onClick={check} disabled={!allPicked}>
              Tekshirish
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setPicked([])} disabled={picked.length === 0}>
              Qaytadan bosish
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={next}>
            Keyingi paragraf →
          </button>
        )}
      </div>
    </div>
  );
}

interface TieerDraft {
  prompt: number;
  fields: Record<TieerKey, string>;
}

const EMPTY_FIELDS: Record<TieerKey, string> = { T: "", I: "", E: "", Ex: "", R: "" };
const DRAFT_KEY = "ep.tieer.draft.v1";
const EMPTY_DRAFT: TieerDraft = { prompt: 0, fields: EMPTY_FIELDS };
const MIN_WORDS_PER_SENTENCE = 4;

/** Starter phrase ready to type after: "This means that …" → "This means that ". */
function starterText(starter: string): string {
  return starter.endsWith("…") ? starter.slice(0, -1) : starter;
}

function sentenceProblems(text: string): string[] {
  const t = text.trim();
  if (!t) return [];
  const problems: string[] = [];
  if (!/^[A-Z]/.test(t)) problems.push("bosh harf bilan boshla");
  if (!/[.!?]$/.test(t)) problems.push("oxiriga nuqta qoʻy");
  if (countWords(t) < MIN_WORDS_PER_SENTENCE) problems.push("juda qisqa");
  return problems;
}

function WriteOwn(): ReactNode {
  const [draft, setDraft] = useStored<TieerDraft>(DRAFT_KEY, EMPTY_DRAFT);
  const [checks, setChecks] = useState<boolean[]>(() => TIEER_CHECKLIST.map(() => false));
  const [showModel, setShowModel] = useState(false);
  const prompt = TIEER_PROMPTS[draft.prompt] ?? TIEER_PROMPTS[0];
  const fields = { ...EMPTY_FIELDS, ...draft.fields };
  const filled = TIEER_ORDER.filter((k) => fields[k].trim() !== "").length;
  const paragraph = TIEER_ORDER.map((k) => `${k}: ${fields[k].trim()}`).join("\n");
  const sample = TIEER_MODELS.find((m) => m.topic === prompt.topic && m.kind === prompt.kind);

  function setField(key: TieerKey, value: string): void {
    setDraft((d) => ({ ...d, fields: { ...EMPTY_FIELDS, ...d.fields, [key]: value } }));
  }

  function choosePrompt(index: number): void {
    setDraft({ prompt: index, fields: EMPTY_FIELDS });
    setChecks(TIEER_CHECKLIST.map(() => false));
    setShowModel(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select className="select select-sm select-bordered" value={draft.prompt} onChange={(e) => choosePrompt(Number(e.target.value))}>
          {TIEER_PROMPTS.map((p, i) => (
            <option key={`${p.topic}-${p.kind}`} value={i}>
              {p.kind}: {p.topic}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => choosePrompt(Math.floor(Math.random() * TIEER_PROMPTS.length))}>
          🎲 Tasodifiy
        </button>
      </div>
      <div className="rounded-box bg-base-200 p-4">
        <p className="text-lg font-semibold">
          {prompt.topic} — <span className="text-primary">{prompt.kind}</span>
        </p>
        <p className="text-sm text-base-content/70">Gʻoya uchun: {prompt.seed}. Har bir qadamga bittadan gap yoz.</p>
      </div>

      <div className="space-y-3">
        {TIEER_STEPS.map((step) => {
          const problems = sentenceProblems(fields[step.key]);
          return (
            <div key={step.key} className="space-y-1">
              <label className="flex flex-wrap items-center gap-2 text-sm font-semibold" htmlFor={`tieer-${step.key}`}>
                <StepBadge step={step.key} /> {step.name}
                <span className="font-normal text-base-content/60">— {step.jobUz.split(".")[0]}.</span>
              </label>
              <div className="flex flex-wrap gap-1">
                {step.starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="btn btn-xs btn-ghost font-mono font-normal"
                    onClick={() => setField(step.key, fields[step.key].trim() ? `${fields[step.key].trim()} ${starterText(s)}` : starterText(s))}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <textarea
                id={`tieer-${step.key}`}
                className="textarea textarea-bordered w-full"
                rows={2}
                value={fields[step.key]}
                onChange={(e) => setField(step.key, e.target.value)}
                spellCheck={false}
              />
              {problems.length > 0 ? <p className="text-xs text-warning">⚠ {problems.join(", ")}</p> : null}
            </div>
          );
        })}
      </div>

      <div className="rounded-box border border-base-300 p-4">
        <p className="font-semibold">TIEER checklist — oʻzing tekshir</p>
        <ul className="mt-2 space-y-1">
          {TIEER_CHECKLIST.map((c, i) => (
            <li key={c.key}>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={checks[i]}
                  onChange={(e) => setChecks((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))}
                />
                <StepBadge step={c.key} /> {c.questionUz}
              </label>
            </li>
          ))}
        </ul>
      </div>

      <WarriorFeedback
        task={`IELTS Writing Task 2 body paragraph written with the teacher's TIEER ladder. Topic: ${prompt.topic} (${prompt.kind}). Each line is labelled with its step (T, I, E, Ex, R). Check every step against the TIEER rules and say which step is weak or missing.`}
        text={paragraph}
        structures={TIEER_STEPS.flatMap((s) => s.starters)}
        ready={filled === TIEER_ORDER.length}
        onResult={(f) => recordAnswer("writing", "tieer-write", f.score >= 6)}
      />

      <div className="flex flex-wrap gap-2">
        {sample ? (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowModel((s) => !s)}>
            {showModel ? "Namunani yashirish" : "Ustoz namunasini koʻrish"}
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => choosePrompt(draft.prompt)} disabled={filled === 0}>
          Tozalash
        </button>
      </div>
      {showModel && sample ? (
        <div className="rounded-box bg-base-200 p-4">
          <ModelParagraph model={sample} />
        </div>
      ) : null}
    </div>
  );
}

export function TieerTrainer(): ReactNode {
  const [mode, setMode] = useState<Mode>("learn");
  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">🪜 TIEER — body paragraf narvoni</h2>
          <span className="badge badge-ghost">Ustoz shabloni · Task 2</span>
        </div>
        <div role="tablist" className="tabs tabs-border flex-wrap">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="tab" className={`tab ${mode === m.id ? "tab-active" : ""}`} onClick={() => setMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        {mode === "learn" ? <Learn /> : null}
        {mode === "order" ? <OrderGame /> : null}
        {mode === "write" ? <WriteOwn /> : null}
      </div>
    </div>
  );
}
