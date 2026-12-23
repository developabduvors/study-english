"use client";

import { useState, type ReactNode } from "react";
import { PARA_CHECKLIST, PARA_FORMS, PARA_MAX_COPIED_WORDS, PARA_QUESTIONS, PARA_SSS, PARA_SYNONYMS, PARA_TRAPS, PARA_WEAPONS } from "@/data/warrior";
import { copiedChunks } from "@/lib/paraphrase-check";
import { recordAnswer } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { countWords } from "@/lib/text";
import { Feedback } from "../ui";
import { WarriorFeedback } from "./WarriorFeedback";

const INDEX_KEY = "ep.paraphrase.index.v1";
const START_INDEX = 0;
const MIN_WORDS = 5;

function Toolkit(): ReactNode {
  return (
    <details className="collapse-arrow collapse rounded-box border border-base-300">
      <summary className="collapse-title font-semibold">📖 Qoida: 4 ta qurol, S-S-S usuli va tuzoqlar</summary>
      <div className="collapse-content space-y-4 text-sm">
        <p className="font-semibold text-primary">Oltin qoida: soʻzlarni oʻzgartir, maʼnoni saqla. Eng yaxshi paraphrase 2 va undan koʻp qurolni birlashtiradi.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {PARA_WEAPONS.map((w, i) => (
            <div key={w.name} className="rounded-box bg-base-200 p-3">
              <p className="font-bold">
                {i + 1}. {w.name}
              </p>
              <p className="font-mono">
                {w.from} → <span className="text-success">{w.to}</span>
              </p>
              <p className="text-xs text-base-content/70">{w.noteUz}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Soʻz</th>
                <th>Sinonimlar</th>
              </tr>
            </thead>
            <tbody>
              {PARA_SYNONYMS.map((s) => (
                <tr key={s.word}>
                  <td className="font-mono">{s.word}</td>
                  <td>{s.options}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Asl</th>
                <th>Qayta qurilgan</th>
              </tr>
            </thead>
            <tbody>
              {PARA_FORMS.map((f) => (
                <tr key={f.from}>
                  <td>{f.from}</td>
                  <td className="text-success">{f.to}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ol className="space-y-1">
          {PARA_SSS.map((s, i) => (
            <li key={s.step}>
              <b>
                {i + 1}. {s.step}
              </b>{" "}
              — {s.doUz}
            </li>
          ))}
        </ol>
        <ul className="space-y-1">
          {PARA_TRAPS.map((t) => (
            <li key={t.titleUz}>
              ⚠️ <b>{t.titleUz}:</b> {t.exampleUz}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

export function ParaphraseTrainer(): ReactNode {
  const [index, setIndex] = useStored<number>(INDEX_KEY, START_INDEX);
  const [text, setText] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [checks, setChecks] = useState<boolean[]>(() => PARA_CHECKLIST.map(() => false));
  const [done, setDone] = useState(0);

  // The stored index only grows or shrinks; wrap it so Oldingi/Keyingi cycle through the list.
  const position = ((index % PARA_QUESTIONS.length) + PARA_QUESTIONS.length) % PARA_QUESTIONS.length;
  const question = PARA_QUESTIONS[position];
  const copied = copiedChunks(question.question, text, PARA_MAX_COPIED_WORDS);
  const words = countWords(text);
  const ready = words >= MIN_WORDS;

  function reveal(): void {
    setRevealed(true);
    setDone((d) => d + 1);
    recordAnswer("writing", "paraphrase", copied.length === 0);
  }

  function go(step: number): void {
    setIndex((i) => i + step);
    setText("");
    setRevealed(false);
    setChecks(PARA_CHECKLIST.map(() => false));
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">🔄 Paraphrase — savolni oʻz soʻzing bilan</h2>
          <span className="badge badge-primary">✔ {done}</span>
        </div>
        <p className="text-sm text-base-content/70">
          Kirishning 1-gapi — savolni paraphrase qilish. Qoida: 1 sinonim + 1 soʻz shakli + 1 yangi tuzilish, ketma-ket {PARA_MAX_COPIED_WORDS} ta soʻz koʻchirilmaydi.
        </p>
        <Toolkit />

        <div className="rounded-box bg-base-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-base-content/50">
            Savol {position + 1} / {PARA_QUESTIONS.length}
          </p>
          <p className="mt-1 text-lg font-semibold">{question.question}</p>
        </div>

        <textarea
          className="textarea textarea-bordered w-full text-lg"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Shu maʼnoni boshqa soʻzlar va boshqa tuzilish bilan yoz…"
          spellCheck={false}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className={`badge ${ready ? "badge-success" : "badge-ghost"}`}>{words} soʻz</span>
          {copied.length > 0 ? (
            <span className="badge badge-warning h-auto py-1">⚠ Savoldan koʻchirilgan: {copied.map((c) => `“${c}”`).join(", ")}</span>
          ) : text.trim() ? (
            <span className="badge badge-success badge-soft">✓ 4 soʻzli boʻlak koʻchirilmagan</span>
          ) : null}
        </div>

        {!revealed ? (
          <button type="button" className="btn btn-primary w-fit" onClick={reveal} disabled={!ready}>
            Tayyor — ustoz javobini ochish
          </button>
        ) : (
          <>
            <Feedback tone={copied.length === 0 ? "success" : "warning"}>
              <span>
                <b>Ustoz javobi:</b> {question.model}
              </span>
            </Feedback>
            <div className="rounded-box border border-base-300 p-4">
              <p className="font-semibold">Warrior checklist</p>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {PARA_CHECKLIST.map((c, i) => (
                  <li key={c}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        checked={checks[i]}
                        onChange={(e) => setChecks((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))}
                      />
                      {c}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        <WarriorFeedback
          task={`Paraphrase of an IELTS Task 2 question for the first sentence of an introduction. Teacher's rules: identical meaning, at least 2 techniques (synonyms, word forms, passive voice, new structure), natural collocations, academic tone, never 4 or more words in a row copied. Question: "${question.question}"`}
          text={text}
          structures={[]}
          ready={ready}
        />

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => go(-1)}>
            ← Oldingi
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => go(1)}>
            Keyingi savol →
          </button>
        </div>
      </div>
    </div>
  );
}
