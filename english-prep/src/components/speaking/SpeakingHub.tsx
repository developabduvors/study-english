"use client";

import { useState, type ReactNode } from "react";
import { ConnectGame } from "./ConnectGame";
import { CueCardGame } from "./CueCardGame";
import { ExtendGame } from "./ExtendGame";
import { RecitationCheck } from "./RecitationCheck";
import { ShadowGame } from "./ShadowGame";
import { TemplateTrainer } from "./TemplateTrainer";

type Tab = "recite" | "template" | "connect" | "shadow" | "extend" | "cue";

const TABS: { id: Tab; label: string }[] = [
  { id: "recite", label: "📜 Yodlash tekshiruvi" },
  { id: "template", label: "👩‍🏫 Ustoz shabloni" },
  { id: "connect", label: "🔗 Bogʻlash" },
  { id: "shadow", label: "🦜 Shadowing" },
  { id: "extend", label: "📈 Part 1" },
  { id: "cue", label: "🎤 Part 2" },
];

export function SpeakingHub(): ReactNode {
  const [tab, setTab] = useState<Tab>("recite");
  return (
    <div className="space-y-4">
      <div className="alert alert-info alert-soft text-sm">
        Avval ustozning shabloni bilan javob berishni yodla → gaplarni bogʻla → ritm bilan takrorla → oxirida 2 daqiqa toʻxtamasdan gapir. Mikrofon uchun Chrome
        yoki Edge ishlat.
      </div>
      <div role="tablist" className="tabs tabs-box w-fit flex-wrap">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" className={`tab ${tab === t.id ? "tab-active" : ""}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "recite" ? <RecitationCheck /> : null}
      {tab === "template" ? <TemplateTrainer /> : null}
      {tab === "connect" ? <ConnectGame /> : null}
      {tab === "shadow" ? <ShadowGame /> : null}
      {tab === "extend" ? <ExtendGame /> : null}
      {tab === "cue" ? <CueCardGame /> : null}
    </div>
  );
}
