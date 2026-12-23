"use client";

import { useState, type ReactNode } from "react";
import { BOTH_VIEWS_PRACTICE, BOTH_VIEWS_QUESTION, BOTH_VIEWS_SECTIONS, BOTH_VIEWS_SIDES, type ViewSide } from "@/data/warrior";
import { recordAnswer } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { countWords } from "@/lib/text";
import { WarriorFeedback } from "./WarriorFeedback";

type Mode = "template" | "write";

const TARGET_WORDS = 250;
const PLACEHOLDER = /(\[[^\]]+\])/;

/** Fixed phrases of the template, with each [gap] shown as "…". */
const TEMPLATE_PHRASES = Array.from(
  new Set(BOTH_VIEWS_SECTIONS.flatMap((s) => s.lines.map((l) => l.template)).filter((t) => !t.startsWith("[")).map((t) => t.replace(/\[[^\]]+\]/g, "…"))),
);

function Template({ text }: { text: string }): ReactNode {
  return (
    <>
      {text.split(PLACEHOLDER).map((part, i) =>
        PLACEHOLDER.test(part) ? (
          <b key={i} className="text-primary">
            {part}
          </b>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function TemplateView(): ReactNode {
  const [side, setSide] = useState<ViewSide>("a");
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set());

  function toggle(id: string): void {
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allIds = BOTH_VIEWS_SECTIONS.flatMap((s) => s.lines.map((_, i) => `${s.id}-${i}`));

  return (
    <div className="space-y-4">
      <div className="rounded-box bg-base-200 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-base-content/50">Namuna savol</p>
        <p className="mt-1 font-semibold">{BOTH_VIEWS_QUESTION}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">Mening fikrim:</span>
        <div className="join">
          {(Object.keys(BOTH_VIEWS_SIDES) as ViewSide[]).map((s) => (
            <button key={s} type="button" className={`btn join-item btn-sm ${side === s ? "btn-primary" : "btn-outline"}`} onClick={() => setSide(s)}>
              {BOTH_VIEWS_SIDES[s]}
            </button>
          ))}
        </div>
        <span className="ml-auto flex gap-1">
          <button type="button" className="btn btn-ghost btn-xs" onClick={() => setFlipped(new Set(allIds))}>
            Hammasi namuna
          </button>
          <button type="button" className="btn btn-ghost btn-xs" onClick={() => setFlipped(new Set())}>
            Hammasi shablon
          </button>
        </span>
      </div>
      <p className="text-xs text-base-content/60">Gapni bossang, shablon ↔ namuna almashadi. Avval shablonni oʻqi, keyin namunasini oʻzing aytib koʻr.</p>

      {BOTH_VIEWS_SECTIONS.map((section, n) => (
        <section key={section.id} className="rounded-box border border-base-300 p-4">
          <p className="font-bold">
            {n + 1}. {section.title} <span className="badge badge-ghost badge-sm">{section.size}</span>
          </p>
          <ul className="mt-2 space-y-1.5">
            {section.lines.map((line, i) => {
              const id = `${section.id}-${i}`;
              const showSample = flipped.has(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => toggle(id)}
                    className={`flex w-full gap-2 rounded-lg p-2 text-left text-sm transition-colors ${showSample ? "bg-success/10" : "hover:bg-base-200"}`}
                  >
                    <span className="badge badge-sm badge-neutral shrink-0">{line.role}</span>
                    <span>{showSample ? line[side] : <Template text={line.template} />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-base-content/70">💡 {section.noteUz}</p>
        </section>
      ))}
    </div>
  );
}

interface EssayDraft {
  question: number;
  parts: Record<string, string>;
}

const DRAFT_KEY = "ep.bothviews.draft.v1";
const EMPTY_DRAFT: EssayDraft = { question: 0, parts: {} };

function WriteEssay(): ReactNode {
  const [draft, setDraft] = useStored<EssayDraft>(DRAFT_KEY, EMPTY_DRAFT);
  const question = BOTH_VIEWS_PRACTICE[draft.question] ?? BOTH_VIEWS_PRACTICE[0];
  const partOf = (id: string): string => draft.parts[id] ?? "";
  const essay = BOTH_VIEWS_SECTIONS.map((s) => partOf(s.id).trim())
    .filter(Boolean)
    .join("\n\n");
  const words = countWords(essay);
  const allWritten = BOTH_VIEWS_SECTIONS.every((s) => partOf(s.id).trim() !== "");

  function setPart(id: string, value: string): void {
    setDraft((d) => ({ ...d, parts: { ...d.parts, [id]: value } }));
  }

  return (
    <div className="space-y-4">
      <select
        className="select select-bordered w-full"
        value={draft.question}
        onChange={(e) => setDraft({ question: Number(e.target.value), parts: {} })}
        aria-label="Essay savoli"
      >
        {BOTH_VIEWS_PRACTICE.map((q, i) => (
          <option key={q} value={i}>
            {i + 1}. {q}
          </option>
        ))}
      </select>
      <div className="rounded-box bg-base-200 p-4">
        <p className="font-semibold">{question}</p>
        <p className="mt-1 text-xs text-base-content/60">
          Kamida {TARGET_WORDS} soʻz. Har bir paragraf ustidagi shablonni ochib, qatorma-qator yoz.
        </p>
      </div>

      {BOTH_VIEWS_SECTIONS.map((section, n) => (
        <div key={section.id} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-semibold" htmlFor={`bv-${section.id}`}>
              {n + 1}. {section.title} <span className="badge badge-ghost badge-sm">{section.size}</span>
            </label>
            <span className="text-xs text-base-content/60">{countWords(partOf(section.id))} soʻz</span>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-xs text-primary">Shablonni koʻrsat</summary>
            <ul className="mt-1 space-y-1 rounded-lg bg-base-200 p-2">
              {section.lines.map((line) => (
                <li key={line.role + line.template}>
                  <span className="badge badge-xs badge-neutral mr-1">{line.role}</span>
                  <Template text={line.template} />
                </li>
              ))}
            </ul>
          </details>
          <textarea
            id={`bv-${section.id}`}
            className="textarea textarea-bordered w-full"
            rows={section.lines.length > 3 ? 6 : 3}
            value={partOf(section.id)}
            onChange={(e) => setPart(section.id, e.target.value)}
            spellCheck={false}
          />
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <span className={`badge ${words >= TARGET_WORDS ? "badge-success" : "badge-warning"}`}>
          Jami: {words} / {TARGET_WORDS}+ soʻz
        </span>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => setDraft((d) => ({ ...d, parts: {} }))} disabled={words === 0}>
          Tozalash
        </button>
      </div>

      <WarriorFeedback
        task={`IELTS Writing Task 2 essay (Discuss both views and give your opinion) written with the teacher's "Discuss both views" template, 250+ words. Check each paragraph against the template and name any missing part. Question: ${question}`}
        text={essay}
        structures={TEMPLATE_PHRASES}
        ready={allWritten}
        onResult={(f) => recordAnswer("writing", "both-views", f.score >= 6)}
      />
    </div>
  );
}

export function BothViewsTrainer(): ReactNode {
  const [mode, setMode] = useState<Mode>("template");
  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">⚖️ Discuss both views — essay shabloni</h2>
          <span className="badge badge-ghost">Ustoz shabloni · Task 2</span>
        </div>
        <div role="tablist" className="tabs tabs-border">
          <button type="button" role="tab" className={`tab ${mode === "template" ? "tab-active" : ""}`} onClick={() => setMode("template")}>
            📖 Shablon va namuna
          </button>
          <button type="button" role="tab" className={`tab ${mode === "write" ? "tab-active" : ""}`} onClick={() => setMode("write")}>
            ✍️ Essay yoz
          </button>
        </div>
        {mode === "template" ? <TemplateView /> : <WriteEssay />}
      </div>
    </div>
  );
}
