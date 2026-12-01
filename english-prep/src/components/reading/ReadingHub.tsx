"use client";

import { useState, type ReactNode } from "react";
import { Lightbulb, Sparkles } from "lucide-react";
import { ai } from "@/lib/ai/client";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/ai/schemas";
import { toBank, usePools } from "@/lib/bank";
import { useStored } from "@/lib/storage";
import { AiButton } from "../AiButton";
import { ContextGame } from "./ContextGame";
import { PassageView } from "./PassageView";

const LEVEL_KEY = "ep.readingLevel.v1";
const DEFAULT_LEVEL: CefrLevel = "A2";
type LevelFilter = CefrLevel | "all";

export function ReadingHub(): ReactNode {
  const pools = usePools();
  const [level, setLevel] = useStored<CefrLevel>(LEVEL_KEY, DEFAULT_LEVEL);
  const [filter, setFilter] = useState<LevelFilter>("all");
  const [selectedId, setSelectedId] = useState<string | "context">(pools.reading[0]?.id ?? "context");
  const selected = pools.reading.find((p) => p.id === selectedId) ?? pools.reading[0];
  const aiIds = new Set(pools.bank.reading.map((p) => p.id));

  async function generate(): Promise<string> {
    // Titles of every passage seen so far, newest first, so the AI writes about something new.
    const avoid = pools.reading.map((p) => p.title).slice(0, 40);
    const result = await ai.readingAtLevel({ level, avoid });
    const passage = toBank.reading(result.data);
    setSelectedId(passage.id);
    setFilter("all");
    return `Yangi ${passage.level} matn: “${passage.title}”${result.fromBank ? " (AI limiti tugagan — saqlangan bankdan)" : ""}`;
  }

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
