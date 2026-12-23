"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import { TEACHER_STRUCTURES } from "@/data/teacher";
import { DEFAULT_STRUCTURES } from "@/data/writing";
import { matchesStructure } from "@/lib/writing-check";
import { useStructures } from "./useStructures";

export function StructuresManager(): ReactNode {
  const { mine, setCustom } = useStructures();
  const [pattern, setPattern] = useState("");
  const [meaningUz, setMeaningUz] = useState("");
  const [example, setExample] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    const cleanPattern = pattern.trim();
    if (!cleanPattern.includes("___")) {
      setError("Strukturada toʻldiriladigan joylarni ___ (3 ta pastki chiziq) bilan belgila. Masalan: “Not only ___ but also ___.”");
      return;
    }
    if (example.trim() && !matchesStructure(cleanPattern, example)) {
      setError("Misol gap strukturaga mos kelmayapti. Struktura soʻzlarini misolda aynan yozganingni tekshir.");
      return;
    }
    setCustom((prev) => [
      {
        id: `custom-${Date.now()}`,
        pattern: cleanPattern,
        meaningUz: meaningUz.trim() || "Ustoz strukturasi",
        example: example.trim(),
        custom: true,
      },
      ...prev,
    ]);
    setPattern("");
    setMeaningUz("");
    setExample("");
    setError(null);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="card card-enter bg-base-100">
        <div className="card-body gap-3">
          <h2 className="card-title">➕ Ustozimning strukturasini qoʻshish</h2>
          <p className="text-sm text-base-content/70">
            Ustoz bergan har bir strukturani shu yerga yoz. <b>___</b> — sen toʻldiradigan joy. Qavs ichidagi soʻz ixtiyoriy: “I think (that) ___.”
          </p>
          <input className="input input-bordered w-full" placeholder="Masalan: The main reason why ___ is that ___." value={pattern} onChange={(e) => setPattern(e.target.value)} />
          <input className="input input-bordered w-full" placeholder="Maʼnosi (oʻzbekcha) — ixtiyoriy" value={meaningUz} onChange={(e) => setMeaningUz(e.target.value)} />
          <input className="input input-bordered w-full" placeholder="Misol gap — ixtiyoriy" value={example} onChange={(e) => setExample(e.target.value)} />
          {error ? <div className="alert alert-error alert-soft text-sm">{error}</div> : null}
          <button type="submit" className="btn btn-primary w-fit">
            Qoʻshish
          </button>
        </div>
      </form>

      <div className="card bg-base-100">
        <div className="card-body">
          <h3 className="card-title text-lg">⭐ Oʻzim qoʻshganlar ({mine.length})</h3>
          {mine.length === 0 ? <p className="text-sm text-base-content/60">Hali yoʻq. Ustoz bergan strukturalarni yuqoridan qoʻsh — oʻyinlarda ular birinchi chiqadi.</p> : null}
          <ul className="space-y-2">
            {mine.map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-3 rounded-box bg-base-200 p-3">
                <div>
                  <p className="font-mono font-semibold">{s.pattern}</p>
                  <p className="text-sm">{s.meaningUz}</p>
                  {s.example ? <p className="text-sm italic text-base-content/70">{s.example}</p> : null}
                </div>
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => setCustom((prev) => prev.filter((x) => x.id !== s.id))} aria-label="Oʻchirish">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card border-amber-400/40 bg-base-100">
        <div className="card-body">
          <h3 className="card-title text-lg">👩‍🏫 Ustoz shablonlari ({TEACHER_STRUCTURES.length})</h3>
          <p className="text-sm text-base-content/60">Telegram guruhdagi darslardan olindi: speaking shabloni, linkerlar, too/enough va Part 2 namunasi.</p>
          <ul className="grid gap-2 md:grid-cols-2">
            {TEACHER_STRUCTURES.map((s) => (
              <li key={s.id} className="rounded-box bg-amber-500/10 p-3">
                <p className="font-mono text-sm font-semibold">{s.pattern}</p>
                <p className="text-sm">{s.meaningUz}</p>
                <p className="text-sm italic text-base-content/70">{s.example}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <details className="collapse-arrow collapse bg-base-100">
        <summary className="collapse-title font-semibold">📚 Qoʻshimcha tayyor strukturalar ({DEFAULT_STRUCTURES.length})</summary>
        <div className="collapse-content">
          <ul className="space-y-2">
            {DEFAULT_STRUCTURES.map((s) => (
              <li key={s.id} className="rounded-box bg-base-200 p-3">
                <p className="font-mono font-semibold">{s.pattern}</p>
                <p className="text-sm">{s.meaningUz}</p>
                <p className="text-sm italic text-base-content/70">{s.example}</p>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  );
}
