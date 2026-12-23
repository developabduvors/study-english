"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Lightbulb, Sparkles } from "lucide-react";
import { AiError, ai, useAiStatus } from "@/lib/ai/client";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/ai/schemas";
import { toBank, usePools } from "@/lib/bank";
import { useStored } from "@/lib/storage";
import { localDay } from "@/lib/study-time";
import { AiButton } from "../AiButton";
import { ContextGame } from "./ContextGame";
import { PassageView } from "./PassageView";

const LEVEL_KEY = "ep.readingLevel.v1";
const DEFAULT_LEVEL: CefrLevel = "A2";
type LevelFilter = CefrLevel | "all";

/** Once a day the hub asks the AI for a fresh passage on its own, so there is always something new to read. */
interface AutoReading {
  enabled: boolean;
  lastDay: string;
}
const AUTO_KEY = "ep.readingAuto.v1";
const DEFAULT_AUTO: AutoReading = { enabled: true, lastDay: "" };

export function ReadingHub(): ReactNode {
  const pools = usePools();
  const [level, setLevel] = useStored<CefrLevel>(LEVEL_KEY, DEFAULT_LEVEL);
  const [filter, setFilter] = useState<LevelFilter>("all");
  const [selectedId, setSelectedId] = useState<string | "context">(pools.reading[0]?.id ?? "context");
  const selected = pools.reading.find((p) => p.id === selectedId) ?? pools.reading[0];
  const aiIds = new Set(pools.bank.reading.map((p) => p.id));
  const status = useAiStatus();
  const [auto, setAuto] = useStored<AutoReading>(AUTO_KEY, DEFAULT_AUTO);
  const [autoNote, setAutoNote] = useState<{ ok: boolean; text: string } | null>(null);
  const autoStarted = useRef(false);

  /** Asks the AI for a passage the learner has not seen and saves it to the local bank. */
  async function createPassage(): Promise<{ id: string; message: string }> {
    // Titles of every passage seen so far, newest first, so the AI writes about something new.
    const avoid = pools.reading.map((p) => p.title).slice(0, 40);
    const result = await ai.readingAtLevel({ level, avoid });
    const passage = toBank.reading(result.data);
    return {
      id: passage.id,
      message: `Yangi ${passage.level} matn: “${passage.title}”${result.fromBank ? " (AI limiti tugagan — saqlangan bankdan)" : ""}`,
    };
  }

  function open(id: string): void {
    setSelectedId(id);
    setFilter("all");
  }

  async function generate(): Promise<string> {
    const created = await createPassage();
    open(created.id);
    return created.message;
  }

  useEffect(() => {
    if (!status?.provider || !auto.enabled || autoStarted.current) return;
    const today = localDay(new Date());
    if (auto.lastDay === today) return;
    autoStarted.current = true;
    // Mark the day first so a second tab or a remount does not generate a duplicate.
    setAuto((a) => ({ ...a, lastDay: today }));
    createPassage()
      .then((created) => {
        open(created.id);
        setAutoNote({ ok: true, text: `🆕 Bugungi avtomatik matn tayyor. ${created.message}` });
      })
      .catch((error: unknown) => {
        setAuto((a) => ({ ...a, lastDay: "" }));
        setAutoNote({ ok: false, text: `Bugungi matnni yaratib boʻlmadi: ${error instanceof AiError ? error.message : "AI xatosi"}. Keyinroq qayta urinadi.` });
      });
    // createPassage() only reads current state when it runs; re-running for its identity would repeat the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.provider, auto.enabled, auto.lastDay, setAuto]);

  return (
    <div className="space-y-4">
      <div className="alert alert-info alert-soft items-start text-sm">
        <Lightbulb className="size-5 shrink-0" />
        <div>
          <b>Strategiya:</b> 1) Avval savolni oʻqi va kalit soʻzni belgila. 2) Matndan oʻsha soʻz yoki uning <b>sinonimini</b> qidir. 3) Atrofidagi
          1–2 gapni diqqat bilan oʻqi. Butun matnni tarjima qilma! Xato qilsang — javob emas, <b>joyi</b> koʻrsatiladi.
        </div>
      </div>

      <div className="card bg-base-100">
        <div className="card-body gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">Matnni tanla ({pools.reading.length} ta)</p>
            <div className="flex flex-wrap items-start gap-2">
              <select className="select select-bordered select-sm w-24" value={level} onChange={(e) => setLevel(e.target.value as CefrLevel)} aria-label="Yangi matn darajasi">
                {CEFR_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <AiButton label={`AI: yangi ${level} matn`} onRun={generate} />
            </div>
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="toggle toggle-sm toggle-success" checked={auto.enabled} onChange={(e) => setAuto((a) => ({ ...a, enabled: e.target.checked }))} />
            Har kuni avtomatik yangi {level} matn{status && !status.provider ? " (AI ulanmagan)" : ""}
          </label>
          {autoNote ? <p className={`text-sm ${autoNote.ok ? "text-success" : "text-error"}`}>{autoNote.text}</p> : null}
          <div role="tablist" className="tabs tabs-border w-fit">
            {(["all", ...CEFR_LEVELS] as const).map((l) => (
              <button key={l} type="button" role="tab" className={`tab ${filter === l ? "tab-active" : ""}`} onClick={() => setFilter(l)}>
                {l === "all" ? "Hammasi" : l} ({l === "all" ? pools.reading.length : pools.reading.filter((p) => p.level === l).length})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {pools.reading.filter((p) => filter === "all" || p.level === filter).map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn btn-sm gap-1 ${selectedId === p.id ? "btn-primary" : "btn-outline"}`}
                onClick={() => setSelectedId(p.id)}
              >
                {aiIds.has(p.id) ? <Sparkles className="size-3.5" /> : null}
                {p.title}
                <span className="badge badge-xs">{p.level}</span>
              </button>
            ))}
            <button type="button" className={`btn btn-sm ${selectedId === "context" ? "btn-primary" : "btn-outline"}`} onClick={() => setSelectedId("context")}>
              🕵️ Kontekstdan top
            </button>
          </div>
        </div>
      </div>

      {selectedId === "context" || !selected ? <ContextGame /> : <PassageView key={selected.id} passage={selected} mode="practice" />}
    </div>
  );
}
