"use client";

import { useState, type ReactNode } from "react";
import type { MapFill, MapShape, MapTask } from "@/data/listening";
import { recordAnswer } from "@/lib/progress";
import { Feedback } from "../ui";
import { AudioPlayer } from "./AudioPlayer";
import { ListeningHelp } from "./ListeningHelp";

const FILL_CLASS: Record<MapFill, string> = {
  road: "fill-base-300",
  water: "fill-info/40",
  tree: "fill-success/60",
  building: "fill-base-200",
  field: "fill-success/20",
};

function Shape({ shape }: { shape: MapShape }): ReactNode {
  if (shape.kind === "here") {
    return (
      <g>
        <circle cx={shape.x} cy={shape.y - 6} r={6} className="fill-error" />
        <text x={shape.x + 10} y={shape.y - 2} className="fill-error text-[10px] font-bold">
          {shape.label}
        </text>
      </g>
    );
  }
  if (shape.kind === "ellipse") {
    return (
      <g>
        <ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} className={FILL_CLASS[shape.fill]} />
        {shape.label ? (
          <text x={shape.cx} y={shape.cy + 4} textAnchor="middle" className="fill-base-content text-[11px] italic">
            {shape.label}
          </text>
        ) : null}
      </g>
    );
  }
  const cx = shape.labelX ?? shape.x + shape.w / 2;
  const cy = shape.y + shape.h / 2;
  return (
    <g>
      <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} className={FILL_CLASS[shape.fill]} />
      {shape.label ? (
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          transform={shape.vertical ? `rotate(-90 ${cx} ${cy})` : undefined}
          className="fill-base-content/70 text-[10px] font-semibold uppercase tracking-widest"
        >
          {shape.label}
        </text>
      ) : null}
    </g>
  );
}

interface MapTaskViewProps {
  task: MapTask;
  maxPlays: number;
  rate: number;
}

export function MapTaskView({ task, maxPlays, rate }: MapTaskViewProps): ReactNode {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [revealed, setRevealed] = useState<string[]>([]);
  const letters = task.slots.map((s) => s.letter);

  function check(): void {
    task.questions.forEach((q) => recordAnswer("listening", "map", answers[q.place] === q.answer));
    setChecked(true);
  }

  const score = task.questions.filter((q) => answers[q.place] === q.answer).length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        <p className="text-sm">{task.instructionUz}</p>
        <AudioPlayer lines={task.lines} maxPlays={maxPlays} rate={rate} unlocked={checked} />
        <svg viewBox="0 0 400 300" className="w-full rounded-box border border-base-300 bg-success/10" role="img" aria-label={`${task.title} map`}>
          {task.shapes.map((shape, i) => (
            <Shape key={i} shape={shape} />
          ))}
          {task.slots.map((slot) => {
            // Only show labels the learner got right or chose to reveal — the map must not give answers away.
            const match = checked ? task.questions.find((q) => q.answer === slot.letter) : undefined;
            const correctPlace = match && (answers[match.place] === match.answer || revealed.includes(match.place)) ? match.place : undefined;
            return (
              <g key={slot.letter}>
                <rect x={slot.x} y={slot.y} width={slot.w} height={slot.h} rx={4} className="fill-base-100 stroke-base-content/50" strokeWidth={1.5} />
                <text x={slot.x + slot.w / 2} y={slot.y + slot.h / 2 + (correctPlace ? 0 : 6)} textAnchor="middle" className="fill-base-content text-[16px] font-bold">
                  {slot.letter}
                </text>
                {correctPlace ? (
                  <text x={slot.x + slot.w / 2} y={slot.y + slot.h - 4} textAnchor="middle" className="fill-success text-[8px] font-semibold">
                    {correctPlace}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-semibold">{task.title}: har bir joy uchun harf tanla</h3>
        {task.questions.map((q, i) => {
          const value = answers[q.place] ?? "";
          const isRight = checked && value === q.answer;
          return (
            <div key={q.place} className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="w-6 font-mono text-base-content/60">{i + 1}.</span>
              <span className="flex-1 font-medium">{q.place}</span>
              <select
                className={`select select-bordered w-24 ${checked ? (isRight ? "select-success" : "select-error") : ""}`}
                value={value}
                disabled={checked}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.place]: e.target.value }))}
              >
                <option value="">—</option>
                {letters.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              {checked && !isRight ? (
                revealed.includes(q.place) ? (
                  <span className="badge badge-success">{q.answer}</span>
                ) : (
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => setRevealed((r) => [...r, q.place])}>
                    Javob
                  </button>
                )
              ) : null}
            </div>
            {checked && !isRight ? (
              <div className="ml-9">
                <ListeningHelp
                  lines={task.lines}
                  question={`Map labelling: which letter (A–H) is the ${q.place}? Letters on the map: ${letters.join(", ")}.`}
                  correct={q.answer}
                  answer={value}
                />
              </div>
            ) : null}
            </div>
          );
        })}

        {!checked ? (
          <button type="button" className="btn btn-primary" onClick={check}>
            Javoblarni tekshirish
          </button>
        ) : (
          <>
            <Feedback tone={score === task.questions.length ? "success" : score >= 3 ? "warning" : "error"}>
              Natija: {score} / {task.questions.length}.{" "}
              {score < task.questions.length
                ? "Skriptni oʻqib, nega xato qilganingni top: koʻpincha “opposite”, “next to”, “behind” yoki chalgʻituvchi (“used to be…”, “not the big one”) sabab boʻladi."
                : "Ajoyib!"}
            </Feedback>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowScript((s) => !s)}>
              {showScript ? "Skriptni yashirish" : "📄 Skriptni koʻrish"}
            </button>
            {showScript ? (
              <div className="rounded-box bg-base-200 p-4 text-sm leading-relaxed">
                {task.lines.map((line, i) => (
                  <p key={i}>{line.text}</p>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
