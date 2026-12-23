"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { TEACHER_RECITATIONS, type RecitationText } from "@/data/speaking";
import { ai } from "@/lib/ai/client";
import type { RecitationFeedback } from "@/lib/ai/schemas";
import { recordAnswer } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { AiButton } from "../AiButton";
import { Feedback } from "../ui";
import { SpeechBox } from "./SpeechBox";

const OWN_KEY = "ep.recitations.v1";
const EMPTY_OWN: RecitationText[] = [];
const CUE_WORDS = 3;
const MIN_WORD_LENGTH = 4;
const PASS_COVERAGE = 70;

// Common words carry no idea, so they don't count towards coverage.
const STOPWORDS = new Set(
  "that this with have from they were there their what when where which while would could should about after before just than then them these those into only also very some such your yours mine ours been being does doing more most much many other over even half".split(" "),
);

function paragraphsOf(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function keyWords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return [...new Set(words.filter((w) => w.length >= MIN_WORD_LENGTH && !STOPWORDS.has(w)))];
}

/** First words of every sentence — a memory cue that doesn't give the whole text away. */
function cueOf(paragraph: string): string {
  return paragraph
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => `${sentence.split(/\s+/).slice(0, CUE_WORDS).join(" ")}…`)
    .join("  ");
}

interface LocalResult {
  coverage: number;
  paragraphs: { coverage: number; missing: string[] }[];
}

function localCheck(reference: string, said: string): LocalResult {
  const spoken = new Set(said.toLowerCase().match(/[a-z']+/g) ?? []);
  const paragraphs = paragraphsOf(reference).map((p) => {
    const words = keyWords(p);
    const missing = words.filter((w) => !spoken.has(w));
    return { coverage: words.length === 0 ? 100 : Math.round(((words.length - missing.length) / words.length) * 100), missing };
  });
  const all = keyWords(reference);
  const hit = all.filter((w) => spoken.has(w)).length;
  return { coverage: all.length === 0 ? 0 : Math.round((hit / all.length) * 100), paragraphs };
}

export function RecitationCheck(): ReactNode {
  const [own, setOwn] = useStored<RecitationText[]>(OWN_KEY, EMPTY_OWN);
  const texts = [...TEACHER_RECITATIONS, ...own];
  const [selectedId, setSelectedId] = useState(texts[0]?.id ?? "");
  const selected = texts.find((t) => t.id === selectedId) ?? texts[0];

  const [view, setView] = useState<"full" | "cue" | "hidden">("full");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newText, setNewText] = useState("");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<RecitationFeedback | null>(null);
  const [attempt, setAttempt] = useState(0);

  function choose(id: string): void {
    setSelectedId(id);
    setSaid(null);
    setAiResult(null);
    setView("full");
  }

  function addText(): void {
    const text = newText.trim();
    if (text.length < 20) return;
    const item: RecitationText = { id: `own-${Date.now().toString(36)}`, title: newTitle.trim() || "Mening matnim", text };
    setOwn((prev) => [item, ...prev]);
    setAdding(false);
    setNewTitle("");
    setNewText("");
    choose(item.id);
  }

  function submit(text: string): void {
    if (!selected) return;
    setSaid(text);
    setAiResult(null);
    setView("full");
    recordAnswer("speaking", "recitation", localCheck(selected.text, text).coverage >= PASS_COVERAGE);
  }

  async function runAi(): Promise<string> {
    if (!selected || !said) return "";
    const result = await ai.recitation(selected.title, selected.text, said);
    setAiResult(result);
    return `AI tekshirdi: ${Math.round(result.coverage)}% gʻoyalar aytildi.`;
  }

  if (!selected) return null;
  const local = said ? localCheck(selected.text, said) : null;
  const paragraphs = paragraphsOf(selected.text);

  return (
    <div className="space-y-4">
      <div className="card bg-base-100">
        <div className="card-body gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">Qaysi matnni yodlayapsan?</p>
            <button type="button" className="btn btn-sm btn-outline gap-1" onClick={() => setAdding((a) => !a)}>
              <Plus className="size-4" /> Oʻz matnimni qoʻshish
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {texts.map((t) => (
              <span key={t.id} className="join">
                <button type="button" className={`btn btn-sm join-item ${t.id === selected.id ? "btn-primary" : "btn-outline"}`} onClick={() => choose(t.id)}>
                  {t.title}
                </button>
                {t.id.startsWith("own-") ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline join-item"
                    aria-label={`${t.title} — oʻchirish`}
                    onClick={() => {
                      setOwn((prev) => prev.filter((x) => x.id !== t.id));
                      if (t.id === selected.id) choose(TEACHER_RECITATIONS[0]?.id ?? "");
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
          {adding ? (
            <div className="space-y-2 rounded-box bg-base-200 p-3">
              <input id="recitation-title" className="input input-bordered w-full" placeholder="Sarlavha (masalan: Speaking — Family)" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
              <textarea
                id="recitation-text"
                className="textarea textarea-bordered w-full"
                rows={6}
                placeholder="Yodlaydigan matnni shu yerga qoʻy. Abzatslar orasida boʻsh qator qoldir."
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
              />
              <button type="button" className="btn btn-primary btn-sm" disabled={newText.trim().length < 20} onClick={addText}>
                Saqlash
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="card bg-base-100">
        <div className="card-body gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="card-title text-lg">{selected.title}</h3>
            <div role="tablist" className="tabs tabs-box tabs-sm">
              <button type="button" role="tab" className={`tab gap-1 ${view === "full" ? "tab-active" : ""}`} onClick={() => setView("full")}>
                <Eye className="size-3.5" /> Toʻliq
              </button>
              <button type="button" role="tab" className={`tab ${view === "cue" ? "tab-active" : ""}`} onClick={() => setView("cue")}>
                Eslatma
              </button>
              <button type="button" role="tab" className={`tab gap-1 ${view === "hidden" ? "tab-active" : ""}`} onClick={() => setView("hidden")}>
                <EyeOff className="size-3.5" /> Yashirish
              </button>
            </div>
          </div>
          {selected.source ? <p className="text-xs text-base-content/60">{selected.source}</p> : null}
          {view === "hidden" ? (
            <p className="rounded-box bg-base-200 p-4 text-base-content/60">Matn yashirildi. Endi pastda yoddan aytib ber.</p>
          ) : (
            <ol className="space-y-3">
              {paragraphs.map((p, i) => {
                const missing = new Set(local?.paragraphs[i]?.missing ?? []);
                return (
                  <li key={i} className="rounded-box bg-base-200 p-3 leading-relaxed">
                    <span className="mr-2 font-mono text-xs text-base-content/50">{i + 1}</span>
                    {view === "cue"
                      ? cueOf(p)
                      : p.split(/(\s+)/).map((token, j) => {
                          const word = token.toLowerCase().replace(/[^a-z']/g, "");
                          return missing.has(word) ? (
                            <mark key={j} className="rounded bg-error/20 px-0.5 text-error">
                              {token}
                            </mark>
                          ) : (
                            <span key={j}>{token}</span>
                          );
                        })}
                    {local ? <span className="badge badge-sm badge-soft ml-2 align-middle">{local.paragraphs[i]?.coverage ?? 0}%</span> : null}
                  </li>
                );
              })}
            </ol>
          )}
          {local ? <p className="text-xs text-base-content/60">Qizil soʻzlar — aytilmagan muhim soʻzlar. Soʻzma-soʻz shart emas: maʼnosi bir xil boʻlsa, AI tekshiruvi buni hisobga oladi.</p> : null}
        </div>
      </div>

      <div className="card bg-base-100">
        <div className="card-body gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Yoddan aytib ber</h3>
            <label className="label cursor-pointer gap-2 text-sm">
              <input type="checkbox" className="toggle toggle-sm" checked={typing} onChange={(e) => setTyping(e.target.checked)} />
              Yozib kiritaman
            </label>
          </div>
          {typing ? (
            <div className="space-y-2">
              <textarea
                id="recitation-typed"
                className="textarea textarea-bordered w-full"
                rows={6}
                placeholder="Yodlaganingni yoz…"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <button type="button" className="btn btn-primary btn-sm" disabled={typed.trim().length < 3} onClick={() => submit(typed)}>
                Tekshirish
              </button>
            </div>
          ) : (
            <SpeechBox key={attempt} onDone={submit} />
          )}

          {local ? (
            <div className="space-y-3 border-t border-base-300 pt-3">
              <Feedback tone={local.coverage >= PASS_COVERAGE ? "success" : local.coverage >= 40 ? "warning" : "error"}>
                <b>Tez tekshiruv: muhim soʻzlarning {local.coverage}% ini aytding.</b>{" "}
                {local.coverage >= PASS_COVERAGE
                  ? "Darsga deyarli tayyorsan. AI tekshiruvi bilan gʻoyalarni ham tekshir."
                  : "Qizil soʻzlar bor abzatslarni “Eslatma” rejimida yana 2 marta aytib chiq."}
              </Feedback>
              <div className="flex flex-wrap items-start gap-2">
                <AiButton label="AI: gʻoyalar va xatolarni tekshir" onRun={runAi} />
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => {
                    setSaid(null);
                    setAiResult(null);
                    setTyped("");
                    setView("hidden");
                    setAttempt((a) => a + 1);
                  }}
                >
                  Qaytadan aytish
                </button>
              </div>
            </div>
          ) : null}

          {aiResult ? (
            <div className="space-y-3 rounded-box bg-base-200 p-4">
              <p>
                <b>{Math.round(aiResult.coverage)}% gʻoyalar.</b> {aiResult.summaryUz}
              </p>
              {aiResult.missed.length > 0 ? (
                <div>
                  <p className="font-semibold">Tushib qolgan gʻoyalar</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {aiResult.missed.map((m, i) => (
                      <li key={i}>
                        <span className="text-base-content/70">Eslatma:</span> {m.hintUz}
                        <details className="text-xs text-base-content/60">
                          <summary className="cursor-pointer">Asl gapni koʻrish</summary>
                          {m.original}
                        </details>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {aiResult.changed.length > 0 ? (
                <div>
                  <p className="font-semibold">Oʻzgartirib aytgan joylaring</p>
                  <ul className="space-y-1 text-sm">
                    {aiResult.changed.map((c, i) => (
                      <li key={i}>
                        “{c.said}” ← asl: “{c.original}”. <span className="text-base-content/70">{c.okUz}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {aiResult.errors.length > 0 ? (
                <div>
                  <p className="font-semibold">Grammatik xatolar</p>
                  <ul className="space-y-1 text-sm">
                    {aiResult.errors.map((e, i) => (
                      <li key={i}>
                        <span className="text-error">“{e.quote}”</span> → <span className="text-success">{e.correction}</span>. {e.hintUz}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="text-sm">
                <b>Maslahat:</b> {aiResult.tipUz}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
