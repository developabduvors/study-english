"use client";

import { useCallback, useState, type ReactNode } from "react";
import { LINKING_WORDS, OVERUSED_WORDS, type WritingTask } from "@/data/writing";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import type { WritingFeedback } from "@/lib/ai/schemas";
import { toBank, usePools } from "@/lib/bank";
import { AiButton } from "../AiButton";
import { AiFeedbackCard } from "../AiFeedbackCard";
import { recordAnswer } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { countWords } from "@/lib/text";
import { analyseEssay, type EssayAnalysis } from "@/lib/writing-check";
import { Countdown } from "../Countdown";
import { useStructures } from "./useStructures";

interface SavedWriting {
  id: string;
  taskId: string;
  date: string;
  words: number;
  text: string;
}

const WRITINGS_KEY = "ep.writings.v1";
const EMPTY_WRITINGS: SavedWriting[] = [];
const MIN_LINKING = 4;
const MIN_STRUCTURES = 2;
const MAX_HISTORY = 20;
const PARAGRAPH_BREAK = "\n\n";

interface CheckItem {
  ok: boolean;
  text: string;
}

function buildChecklist(task: WritingTask, a: EssayAnalysis): CheckItem[] {
  const items: CheckItem[] = [
    { ok: a.words >= task.minWords && a.words <= task.maxWords + 10, text: `Soʻzlar soni: ${a.words} (kerak ${task.minWords}–${task.maxWords})` },
    { ok: a.paragraphs >= task.minParagraphs, text: `Paragraflar: ${a.paragraphs} (kamida ${task.minParagraphs})` },
    { ok: a.structuresUsed.length >= MIN_STRUCTURES, text: `Strukturalar: ${a.structuresUsed.length} ta (kamida ${MIN_STRUCTURES})` },
    { ok: a.linkingUsed.length >= MIN_LINKING, text: `Bogʻlovchi soʻzlar: ${a.linkingUsed.length} xil (kamida ${MIN_LINKING})` },
    { ok: a.lowercaseStarts === 0, text: a.lowercaseStarts === 0 ? "Hamma gaplar bosh harf bilan boshlangan" : `${a.lowercaseStarts} ta gap kichik harf bilan boshlangan` },
    { ok: a.lowercaseI === 0, text: a.lowercaseI === 0 ? "“I” toʻgʻri yozilgan" : `“i” ${a.lowercaseI} marta kichik harf bilan yozilgan` },
    { ok: a.averageSentenceLength >= 7 && a.averageSentenceLength <= 22, text: `Gapning oʻrtacha uzunligi: ${a.averageSentenceLength} soʻz (7–22 yaxshi)` },
  ];
  if (task.kind === "email") {
    items.push({ ok: a.hasGreeting, text: a.hasGreeting ? "Salomlashish bor (Dear/Hi …)" : "Salomlashish yoʻq — “Dear …,” yoki “Hi …,” bilan boshla" });
    items.push({ ok: a.hasClosing, text: a.hasClosing ? "Yakunlash bor (Best wishes …)" : "Yakunlash yoʻq — “Best wishes,” + ismingni yoz" });
  }
  return items;
}

export function TimedTask(): ReactNode {
  const { all } = useStructures();
  const [history, setHistory] = useStored<SavedWriting[]>(WRITINGS_KEY, EMPTY_WRITINGS);
  const [task, setTask] = useState<WritingTask | null>(null);
  const [text, setText] = useState("");
  const [running, setRunning] = useState(false);
  const [analysis, setAnalysis] = useState<EssayAnalysis | null>(null);
  const [selfChecks, setSelfChecks] = useState<boolean[]>([]);
  const [timeUp, setTimeUp] = useState(false);
  const [session, setSession] = useState(0);
  const pools = usePools();
  const status = useAiStatus();
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [feedbackState, setFeedbackState] = useState<"idle" | "loading" | "error">("idle");
  const [feedbackError, setFeedbackError] = useState("");

  async function requestFeedback(): Promise<void> {
    if (!task) return;
    setFeedbackState("loading");
    try {
      const result = await ai.writingFeedback(`${task.prompt} Cover: ${task.points.join("; ")}. ${task.minWords}-${task.maxWords} words.`, text, all.map((s) => s.pattern));
      setFeedback(result);
      setFeedbackState("idle");
      if (status?.obsidian) {
        const markdown = [
          `**Baho:** ${result.score}/10`,
          result.summaryUz,
          `**Topshiriq:** ${result.taskUz}`,
          ...result.errors.map((e) => `- ❌ “${e.quote}” → ✅ ${e.correction} — ${e.hintUz}`),
          `**Keyingi qadam:** ${result.nextStepUz}`,
        ].join(PARAGRAPH_BREAK);
        void ai.saveWriting({ title: `${task.title} (AI tekshiruv)`, prompt: task.prompt, text, feedback: markdown }).catch(() => undefined);
      }
    } catch (error) {
      setFeedbackState("error");
      setFeedbackError(error instanceof AiError ? error.message : "AI xatosi");
    }
  }

  async function generateTask(): Promise<string> {
    const created = toBank.writing(await ai.writing({ avoid: pools.writing.map((t) => t.prompt) }));
    return `Yangi topshiriq: “${created.title}” — roʻyxat boshida.`;
  }

  const finish = useCallback(
    (fromTimer: boolean) => {
      if (!task) return;
      setRunning(false);
      if (fromTimer) setTimeUp(true);
      const result = analyseEssay(text, all, LINKING_WORDS, OVERUSED_WORDS);
      setAnalysis(result);
      const passed = buildChecklist(task, result).filter((c) => c.ok).length;
      recordAnswer("writing", `task-${task.kind}`, passed >= buildChecklist(task, result).length - 1);
      setHistory((prev) =>
        [{ id: `${Date.now()}`, taskId: task.id, date: new Date().toLocaleString("en-GB"), words: result.words, text }, ...prev].slice(0, MAX_HISTORY),
      );
      if (status?.obsidian && !status.provider) {
        void ai.saveWriting({ title: task.title, prompt: task.prompt, text }).catch(() => undefined);
      }
    },
    [all, setHistory, status, task, text],
  );

  const onTimeUp = useCallback(() => finish(true), [finish]);

  function begin(picked: WritingTask): void {
    setTask(picked);
    setText("");
    setAnalysis(null);
    setFeedback(null);
    setFeedbackState("idle");
    setTimeUp(false);
    setSelfChecks(picked.points.map(() => false));
    setRunning(true);
    setSession((n) => n + 1);
  }

  if (!task) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-base-content/60">{pools.writing.length} ta topshiriq. Boshlasang — vaqt ketadi, toʻxtatib boʻlmaydi.</p>
          <AiButton label="AI: yangi topshiriq" onRun={generateTask} />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {pools.writing.map((t) => (
            <div key={t.id} className="card bg-base-100">
              <div className="card-body p-5">
                <div className="flex items-center justify-between">
                  <h3 className="card-title text-lg">{t.title}</h3>
                  <span className="badge badge-outline">{t.kind}</span>
                </div>
                <p className="text-sm">{t.prompt}</p>
                <p className="text-xs text-base-content/60">
                  ⏱ {t.minutes} daqiqa · {t.minWords}–{t.maxWords} soʻz
                </p>
                <button type="button" className="btn btn-primary btn-sm mt-2 w-fit" onClick={() => begin(t)}>
                  Boshlash (vaqt ketadi!)
                </button>
              </div>
            </div>
          ))}
        </div>
        {history.length > 0 ? (
          <details className="collapse-arrow collapse bg-base-100">
            <summary className="collapse-title font-semibold">🗂 Avvalgi yozuvlarim ({history.length})</summary>
            <div className="collapse-content space-y-3">
              {history.map((h) => (
                <div key={h.id} className="rounded-box bg-base-200 p-3 text-sm">
                  <p className="font-semibold">
                    {pools.writing.find((t) => t.id === h.taskId)?.title ?? h.taskId} · {h.date} · {h.words} soʻz
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{h.text}</p>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    );
  }

  const words = countWords(text);
  const checklist = analysis ? buildChecklist(task, analysis) : [];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <div className="card bg-base-100">
          <div className="card-body gap-2 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="card-title">{task.title}</h3>
              <Countdown key={session} seconds={task.minutes * 60} running={running} onDone={onTimeUp} warnAt={120} />
            </div>
            <p>{task.prompt}</p>
            <ul className="list-inside list-disc text-sm">
              {task.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </div>
        <textarea
          className="textarea textarea-bordered h-80 w-full text-base leading-relaxed"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!running}
          placeholder="Shu yerga yoz. Paragraflarni boʻsh qator bilan ajrat."
          spellCheck={false}
        />
        <div className="flex items-center justify-between">
          <span className={`badge ${words < task.minWords ? "badge-warning" : words > task.maxWords + 10 ? "badge-error" : "badge-success"}`}>{words} soʻz</span>
          {running ? (
            <button type="button" className="btn btn-primary" onClick={() => finish(false)} disabled={words === 0}>
              Topshirish va tekshirish
            </button>
          ) : (
            <button type="button" className="btn btn-outline" onClick={() => setTask(null)}>
              ← Boshqa topshiriq
            </button>
          )}
        </div>
        {analysis && status?.provider && !feedback ? (
          <div className="flex flex-col gap-1">
            <button type="button" className="btn btn-secondary w-fit gap-2" onClick={requestFeedback} disabled={feedbackState === "loading"}>
              {feedbackState === "loading" ? <span className="loading loading-spinner loading-sm" /> : "✨"} AI imtihonchi tekshirsin
            </button>
            {feedbackState === "error" ? <span className="text-sm text-error">{feedbackError}</span> : null}
          </div>
        ) : null}
        {feedback ? (
          <AiFeedbackCard score={feedback.score} summaryUz={feedback.summaryUz} errors={feedback.errors}>
            {feedback.strengthsUz.length > 0 ? (
              <p className="text-sm">
                <b>Yaxshi tomonlar:</b> {feedback.strengthsUz.join(" · ")}
              </p>
            ) : null}
            <p className="text-sm">
              <b>Topshiriq bajarilishi:</b> {feedback.taskUz}
            </p>
            <p className="rounded-xl bg-secondary/10 p-3 text-sm">
              <b>Keyingi qadam:</b> {feedback.nextStepUz}
            </p>
            <p className="text-xs text-base-content/60">Endi xatolarni tuzatib, matnni qayta yozib chiq — shunda esda qoladi.</p>
          </AiFeedbackCard>
        ) : null}
      </div>

      <aside className="space-y-3">
        <div className="card bg-base-100">
          <div className="card-body p-5">
            <h4 className="font-semibold">⭐ Ishlatishing kerak boʻlgan strukturalar</h4>
            <ul className="space-y-1 text-sm">
              {all.slice(0, 8).map((s) => {
                const used = analysis?.structuresUsed.some((u) => u.id === s.id);
                return (
                  <li key={s.id} className={`font-mono ${used ? "text-success" : ""}`}>
                    {used ? "✔ " : "• "}
                    {s.pattern}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {analysis ? (
          <div className="card bg-base-100">
            <div className="card-body p-5">
              {timeUp ? <div className="alert alert-warning alert-soft text-sm">⏰ Vaqt tugadi — imtihondagidek yozuv toʻxtatildi.</div> : null}
              <h4 className="font-semibold">Avtomatik tekshiruv</h4>
              <ul className="space-y-1 text-sm">
                {checklist.map((c) => (
                  <li key={c.text}>
                    {c.ok ? "✅" : "⚠️"} {c.text}
                  </li>
                ))}
              </ul>
              {analysis.linkingUsed.length > 0 ? <p className="text-xs">Bogʻlovchilar: {analysis.linkingUsed.join(", ")}</p> : null}
              {analysis.overused.length > 0 ? (
                <p className="text-xs text-warning">
                  Koʻp takrorlangan: {analysis.overused.map((o) => `${o.word} (${o.count})`).join(", ")} — sinonim ishlat (very good → excellent, nice → lovely).
                </p>
              ) : null}
              <h4 className="mt-3 font-semibold">Oʻzingni tekshir: hamma punktlarga javob berdingmi?</h4>
              {task.points.map((p, i) => (
                <label key={p} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={selfChecks[i] ?? false}
                    onChange={(e) => setSelfChecks((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))}
                  />
                  {p}
                </label>
              ))}
              <p className="mt-2 text-xs text-base-content/60">
                Grammatik xatolarni bu tizim toʻliq topa olmaydi. Matnni ustozingga koʻrsat yoki ertaga yangi koʻz bilan qayta oʻqib chiq.
              </p>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
