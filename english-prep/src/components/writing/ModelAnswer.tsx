"use client";

import { useState, type ReactNode } from "react";
import { Copy, Eye, EyeOff, Languages } from "lucide-react";
import { ai } from "@/lib/ai/client";
import { CEFR_LEVELS, type CefrLevel, type ModelAnswer as ModelAnswerData } from "@/lib/ai/schemas";
import { usePools } from "@/lib/bank";
import { AiButton } from "../AiButton";

/** Writing topics the teacher posted in the group chat. */
const TEACHER_TASKS = [
  "Many young people dream of becoming famous through social media. What are the advantages and disadvantages of being famous? Do the advantages outweigh the disadvantages?",
  "Today, young people are constantly preferring playing online games instead of spending their time on their studies. What are the advantages and disadvantages of this trend? Do the advantages outweigh the disadvantages?",
  "Describe a home that you like but don't want to live in.",
  "Describe a thing you did to learn a language.",
  "Describe a time when you organized a happy event successfully.",
  "Describe a challenging technological problem you faced.",
  "Describe a music event that you didn't enjoy.",
  "Describe a time when you sent a message or an email to someone but received no reply for a long time.",
  "Describe an ad with a famous person in it.",
];

const CUSTOM = "custom";

function countWords(paragraphs: ModelAnswerData["paragraphs"]): number {
  return paragraphs.reduce((sum, p) => sum + p.text.split(/\s+/).filter(Boolean).length, 0);
}

export function ModelAnswer(): ReactNode {
  const pools = usePools();
  const appTasks = pools.writing.map((t) => t.prompt).filter((p) => !TEACHER_TASKS.includes(p));
  const [selected, setSelected] = useState(TEACHER_TASKS[0]);
  const [custom, setCustom] = useState("");
  const [level, setLevel] = useState<CefrLevel>("A2");
  const [answer, setAnswer] = useState<ModelAnswerData | null>(null);
  const [showUz, setShowUz] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState(false);

  const task = selected === CUSTOM ? custom.trim() : selected;

  async function generate(): Promise<string> {
    const result = await ai.modelAnswer(task, level);
    setAnswer(result);
    setHidden(false);
    setCopied(false);
    return `Namuna tayyor: ${countWords(result.paragraphs)} soʻz.`;
  }

  async function copy(): Promise<void> {
    if (!answer) return;
    try {
      await navigator.clipboard.writeText(answer.paragraphs.map((p) => p.text).join("\n\n"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card bg-base-100">
        <div className="card-body gap-3 p-4">
          <p className="font-semibold">Mavzuni tanla — AI shu mavzuga namuna javob yozadi</p>
          <select id="model-task" className="select select-bordered w-full" value={selected} onChange={(e) => setSelected(e.target.value)} aria-label="Writing mavzusi">
            <optgroup label="⭐ Ustoz guruhga tashlagan mavzular">
              {TEACHER_TASKS.map((t) => (
                <option key={t} value={t}>
                  {t.length > 110 ? `${t.slice(0, 110)}…` : t}
                </option>
              ))}
            </optgroup>
            {appTasks.length > 0 ? (
              <optgroup label="Ilovadagi mavzular">
                {appTasks.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </optgroup>
            ) : null}
            <option value={CUSTOM}>✍️ Oʻzim yozaman…</option>
          </select>
          {selected === CUSTOM ? (
            <textarea
              id="model-custom-task"
              className="textarea textarea-bordered w-full"
              rows={3}
              maxLength={600}
              placeholder="Writing savolini shu yerga yoz yoki qoʻy"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
            />
          ) : null}
          <div className="flex flex-wrap items-start gap-2">
            <select className="select select-bordered select-sm w-24" value={level} onChange={(e) => setLevel(e.target.value as CefrLevel)} aria-label="Daraja">
              {CEFR_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            {task.length >= 10 ? <AiButton label={`AI: ${level} namuna yoz`} onRun={generate} /> : <span className="text-sm text-base-content/60">Mavzu kamida 10 ta belgi boʻlsin.</span>}
          </div>
          <p className="text-xs text-base-content/60">
            Namunani koʻchirib topshirma — oʻqib, tuzilishi va iboralarini oʻrgan, keyin “Yashirish”ni bosib, oʻzing yozib koʻr (“⏱ Imtihon yozuvi” tabida AI tekshiradi).
          </p>
        </div>
      </div>

      {answer ? (
        <div className="card bg-base-100">
          <div className="card-body gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="card-title">
                {answer.title} <span className="badge badge-soft badge-primary">{level}</span>
                <span className="badge badge-ghost">{countWords(answer.paragraphs)} soʻz</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-sm btn-outline gap-1" onClick={() => setShowUz((v) => !v)}>
                  <Languages className="size-4" /> {showUz ? "Tarjimani yopish" : "Oʻzbekcha"}
                </button>
                <button type="button" className="btn btn-sm btn-outline gap-1" onClick={() => setHidden((v) => !v)}>
                  {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />} {hidden ? "Koʻrsatish" : "Yashirish"}
                </button>
                <button type="button" className="btn btn-sm btn-outline gap-1" onClick={() => void copy()}>
                  <Copy className="size-4" /> {copied ? "Nusxa olindi" : "Nusxa"}
                </button>
              </div>
            </div>
            <p className="rounded-box bg-base-200 p-3 text-sm">
              <b>Mavzu:</b> {task}
            </p>
            {hidden ? (
              <p className="rounded-box bg-base-200 p-4 text-base-content/60">
                Namuna yashirildi. Faqat paragraf rollari qoldi: {answer.paragraphs.map((p) => p.roleUz).join(" → ")}. Shu tartibda oʻzing yozib koʻr.
              </p>
            ) : (
              <div className="space-y-3">
                {answer.paragraphs.map((p, i) => (
                  <div key={i} className="space-y-1">
                    <span className="badge badge-sm badge-soft">{p.roleUz}</span>
                    <p className="leading-relaxed">{p.text}</p>
                    {showUz ? <p className="text-sm text-base-content/60">{p.uz}</p> : null}
                  </div>
                ))}
              </div>
            )}
            <div>
              <p className="mb-2 font-semibold">Foydali iboralar</p>
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {answer.phrases.map((ph) => (
                  <li key={ph.en}>
                    <b>{ph.en}</b> — {ph.uz}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-sm">
              <b>Maslahat:</b> {answer.tipUz}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
