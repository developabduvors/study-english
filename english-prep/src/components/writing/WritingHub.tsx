"use client";

import { useState, type ReactNode } from "react";
import { BothViewsTrainer } from "./BothViewsTrainer";
import { ModelAnswer } from "./ModelAnswer";
import { OwnSentence } from "./OwnSentence";
import { ParaphraseTrainer } from "./ParaphraseTrainer";
import { StructureBuilder } from "./StructureBuilder";
import { StructuresManager } from "./StructuresManager";
import { TieerTrainer } from "./TieerTrainer";
import { TimedTask } from "./TimedTask";
import { TranslationDrill } from "./TranslationDrill";

type Tab = "structures" | "tieer" | "paraphrase" | "views" | "builder" | "own" | "translate" | "task" | "model";

const TABS: { id: Tab; label: string }[] = [
  { id: "structures", label: "⭐ Strukturalarim" },
  { id: "tieer", label: "🪜 TIEER" },
  { id: "paraphrase", label: "🔄 Paraphrase" },
  { id: "views", label: "⚖️ Both views" },
  { id: "builder", label: "🧱 Quruvchi" },
  { id: "own", label: "✍️ Oʻz gaping" },
  { id: "translate", label: "🔁 Tarjima" },
  { id: "task", label: "⏱ Imtihon yozuvi" },
  { id: "model", label: "🤖 AI namuna" },
];

export function WritingHub(): ReactNode {
  const [tab, setTab] = useState<Tab>("structures");
  return (
    <div className="space-y-4">
      <div role="tablist" className="tabs tabs-box w-fit flex-wrap">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" className={`tab ${tab === t.id ? "tab-active" : ""}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "structures" ? <StructuresManager /> : null}
      {tab === "tieer" ? <TieerTrainer /> : null}
      {tab === "paraphrase" ? <ParaphraseTrainer /> : null}
      {tab === "views" ? <BothViewsTrainer /> : null}
      {tab === "builder" ? <StructureBuilder /> : null}
      {tab === "own" ? <OwnSentence /> : null}
      {tab === "translate" ? <TranslationDrill /> : null}
      {tab === "task" ? <TimedTask /> : null}
      {tab === "model" ? <ModelAnswer /> : null}
    </div>
  );
}
