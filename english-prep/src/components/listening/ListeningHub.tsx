"use client";

import { useState, type ReactNode } from "react";
import { MAP_TASKS } from "@/data/listening";
import { ai } from "@/lib/ai/client";
import { toBank, usePools } from "@/lib/bank";
import { DEFAULT_SETTINGS, SETTINGS_KEY, type Settings } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { AiButton } from "../AiButton";
import { VoicePicker } from "../VoicePicker";
import { FormTaskView } from "./FormTaskView";
import { ListeningResources } from "./ListeningResources";
import { MapTaskView } from "./MapTaskView";
import { NumberDrill } from "./NumberDrill";

type Section = "drill" | "form" | "map" | "free";
type Mode = "exam" | "practice";

const PRACTICE_PLAYS = 2;
const EXAM_RATE = 1;

export function ListeningHub(): ReactNode {
  const [section, setSection] = useState<Section>("drill");
  const [mode, setMode] = useState<Mode>("exam");
  const [formIndex, setFormIndex] = useState(0);
  const [mapIndex, setMapIndex] = useState(0);
  const [settings, setSettings] = useStored<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const pools = usePools();
  const forms = pools.listening;
  const safeFormIndex = Math.min(formIndex, forms.length - 1);

  async function generateForm(): Promise<string> {
    const task = toBank.listening(await ai.listening({ avoid: forms.map((f) => f.title) }));
    setFormIndex(0);
    return `Yangi dialog: “${task.title}” — skriptni koʻrmasdan eshit!`;
  }

  const maxPlays = mode === "exam" ? 1 : PRACTICE_PLAYS;
  const rate = mode === "exam" ? EXAM_RATE : settings.practiceSpeed;
  const modeKey = `${mode}-${rate}`;

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 bg-base-100 p-4 md:flex-row md:items-center md:justify-between">
        <div role="tablist" className="tabs tabs-box w-fit">
          <button type="button" role="tab" className={`tab ${section === "drill" ? "tab-active" : ""}`} onClick={() => setSection("drill")}>
            🔢 Raqam / Spelling
          </button>
          <button type="button" role="tab" className={`tab ${section === "form" ? "tab-active" : ""}`} onClick={() => setSection("form")}>
            📝 Form completion
          </button>
          <button type="button" role="tab" className={`tab ${section === "map" ? "tab-active" : ""}`} onClick={() => setSection("map")}>
            🗺️ Map labelling
          </button>
          <button type="button" role="tab" className={`tab ${section === "free" ? "tab-active" : ""}`} onClick={() => setSection("free")}>
            📚 Bepul manbalar
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <span>Mashq</span>
            <input type="checkbox" className="toggle toggle-error" checked={mode === "exam"} onChange={(e) => setMode(e.target.checked ? "exam" : "practice")} />
            <span className="font-semibold">Imtihon (1 marta)</span>
          </label>
          {mode === "practice" ? (
            <label className="flex items-center gap-2 text-sm">
              Tezlik
              <select
                className="select select-bordered select-xs"
                value={settings.practiceSpeed}
                onChange={(e) => setSettings((s) => ({ ...s, practiceSpeed: Number(e.target.value) }))}
              >
                <option value={0.75}>0.75×</option>
                <option value={0.9}>0.9×</option>
                <option value={1}>1×</option>
              </select>
            </label>
          ) : null}
        </div>
      </div>

      <VoicePicker />

      {mode === "practice" ? (
        <div className="alert alert-warning alert-soft text-sm">
          Mashq rejimida 2 marta va sekinroq eshitasan. Lekin imtihonda faqat 1 marta! Har bir mashqni oxirida imtihon rejimida qayta qil.
        </div>
      ) : null}

      {section === "drill" ? <NumberDrill key={modeKey} rate={rate} maxPlays={maxPlays} /> : null}

      {section === "form" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <TaskPicker titles={forms.map((t) => t.title)} active={safeFormIndex} onPick={setFormIndex} />
            <AiButton label="AI: yangi dialog" onRun={generateForm} />
          </div>
          <FormTaskView key={`${forms[safeFormIndex].id}-${modeKey}`} task={forms[safeFormIndex]} maxPlays={maxPlays} rate={rate} />
        </div>
      ) : null}

      {section === "free" ? <ListeningResources /> : null}

      {section === "map" ? (
        <div className="space-y-3">
          <TaskPicker titles={MAP_TASKS.map((t) => t.title)} active={mapIndex} onPick={setMapIndex} />
          <MapTaskView key={`${MAP_TASKS[mapIndex].id}-${modeKey}`} task={MAP_TASKS[mapIndex]} maxPlays={maxPlays} rate={rate} />
        </div>
      ) : null}
    </div>
  );
}

function TaskPicker({ titles, active, onPick }: { titles: string[]; active: number; onPick: (index: number) => void }): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {titles.map((title, i) => (
        <button key={title} type="button" className={`btn btn-sm ${i === active ? "btn-primary" : "btn-outline"}`} onClick={() => onPick(i)}>
          {i + 1}. {title}
        </button>
      ))}
    </div>
  );
}
