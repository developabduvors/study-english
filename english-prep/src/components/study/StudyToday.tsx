"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Bot, Check, Pencil, RefreshCw, Timer } from "lucide-react";
import { useNow } from "@/lib/hooks";
import { DEFAULT_PLANNER, PLANNER_KEY, replan, type PlannerState } from "@/lib/planner";
import type { Skill } from "@/lib/progress";
import { SECTIONS } from "@/lib/skills";
import { useStored } from "@/lib/storage";
import {
  DEFAULT_GOALS,
  EMPTY_STUDY,
  GOALS_KEY,
  GOAL_SKILLS,
  STUDY_KEY,
  addStudySeconds,
  announceGoal,
  daySeconds,
  formatDuration,
  formatMinutes,
  localDay,
  totalGoalMinutes,
  type Goals,
  type StudyLog,
} from "@/lib/study-time";

const HISTORY_DAYS = 7;
const PRESET_HOURS = [1, 1.5, 2, 3];
const MINUTE_STEP = 5;
const MAX_SKILL_MINUTES = 240;
const WEEKDAYS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
/** Quick-add buttons for study done away from the app (podcast at work, a book, a class). */
const OFF_APP_MINUTES = [15, 30];

/** Scales the current split to a new total, rounded to 5-minute steps. */
function scaleGoals(goals: Goals, hours: number): Goals {
  const current = totalGoalMinutes(goals) || totalGoalMinutes(DEFAULT_GOALS);
  const base = totalGoalMinutes(goals) ? goals : DEFAULT_GOALS;
  const factor = (hours * 60) / current;
  const next = { ...base };
  GOAL_SKILLS.forEach((s) => {
    next[s] = Math.max(0, Math.round((base[s] * factor) / MINUTE_STEP) * MINUTE_STEP);
  });
  return next;
}

const MODE_LABEL: Record<PlannerState["mode"], string> = {
  start: "Boshlangʻich",
  balanced: "Muvozanat",
  focus: "Zaif joyga fokus",
  foundation: "Asosdan boshlash",
};

export function StudyToday(): ReactNode {
  const now = useNow();
  const [log] = useStored<StudyLog>(STUDY_KEY, EMPTY_STUDY);
  const [goals, setGoals] = useStored<Goals>(GOALS_KEY, DEFAULT_GOALS);
  const [editing, setEditing] = useState(false);
  const [planner, setPlanner] = useStored<PlannerState>(PLANNER_KEY, DEFAULT_PLANNER);
  const [offSkill, setOffSkill] = useState<Skill>("listening");
  const [lastAdded, setLastAdded] = useState<{ skill: Skill; minutes: number } | null>(null);

  function addOffApp(minutes: number): void {
    const last = addStudySeconds(offSkill, minutes * 60, new Date()).at(-1);
    if (last) announceGoal(last);
    setLastAdded({ skill: offSkill, minutes });
  }

  function undoOffApp(): void {
    if (!lastAdded) return;
    addStudySeconds(lastAdded.skill, -lastAdded.minutes * 60, new Date());
    setLastAdded(null);
  }

  if (now === null) return <div className="card h-64 animate-pulse bg-base-100" />;

  const todayDate = new Date(now);
  const today = log[localDay(todayDate)];
  const total = daySeconds(today);
  const goalMinutes = totalGoalMinutes(goals);
  const goalSeconds = goalMinutes * 60;
  const percentDone = goalSeconds === 0 ? 0 : Math.min(100, Math.round((total / goalSeconds) * 100));
  const extra = (today?.mock ?? 0) + (today?.coach ?? 0) + (today?.mistakes ?? 0);

  const history = Array.from({ length: HISTORY_DAYS }, (_, i) => {
    const d = new Date(todayDate);
    d.setDate(d.getDate() - (HISTORY_DAYS - 1 - i));
    return { label: WEEKDAYS[d.getDay()], seconds: daySeconds(log[localDay(d)]), isToday: i === HISTORY_DAYS - 1 };
  });
  const maxBar = Math.max(goalSeconds, ...history.map((h) => h.seconds), 1);

  return (
    <div className="card bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">
            <Timer className="size-5 text-primary" /> Bugungi mashgʻulot
          </h2>
          <button type="button" className="btn btn-ghost btn-sm gap-1" onClick={() => setEditing((e) => !e)}>
            {editing ? <Check className="size-4" /> : <Pencil className="size-4" />}
            {editing ? "Tayyor" : "Maqsadni oʻzgartirish"}
          </button>
        </div>

        <div className="rounded-box border border-teal-500/30 bg-teal-500/5 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-bold">
              <Bot className="size-4 text-teal-600" /> Agent rejasi
              {planner.auto ? <span className="badge badge-sm badge-soft badge-info">{MODE_LABEL[planner.mode]}</span> : <span className="badge badge-sm badge-ghost">qoʻlda</span>}
            </span>
            <span className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  className="toggle toggle-xs toggle-info"
                  checked={planner.auto}
                  onChange={(e) => {
                    setPlanner((p) => ({ ...p, auto: e.target.checked }));
                    if (e.target.checked) replan(new Date(now));
                  }}
                />
                Vaqtni agent taqsimlasin
              </label>
              {planner.auto ? (
                <button type="button" className="btn btn-ghost btn-xs gap-1" onClick={() => replan(new Date(now))}>
                  <RefreshCw className="size-3" /> Qayta hisobla
                </button>
              ) : null}
            </span>
          </div>
          {planner.auto && planner.reasonsUz.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs text-base-content/80">
              {planner.reasonsUz.map((r) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
          ) : null}
          {!planner.auto ? <p className="mt-1 text-xs text-base-content/60">Maqsadlarni oʻzing belgilading. Agent har kuni natijangga qarab taqsimlashi uchun yoq.</p> : null}
        </div>

        <div className="grid items-center gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-2">
            <div
              className={`radial-progress bg-base-200 ${percentDone >= 100 ? "text-success" : "text-primary"}`}
              style={{ "--value": percentDone, "--size": "9rem", "--thickness": "0.7rem" } as CSSProperties}
              role="progressbar"
              aria-valuenow={percentDone}
            >
              <span className="text-center">
                <span className="block font-mono text-xl font-extrabold text-base-content">{formatDuration(total)}</span>
                <span className="text-xs text-base-content/60">/ {formatMinutes(goalMinutes)}</span>
              </span>
            </div>
            <p className="text-xs text-base-content/60">
              {percentDone >= 100 ? "Bugungi maqsad bajarildi 🎉" : `Qoldi: ${formatMinutes(Math.max(0, goalMinutes - total / 60))}`}
            </p>
          </div>

          <div className="space-y-2.5">
            {GOAL_SKILLS.map((skill) => {
              const meta = SECTIONS[skill];
              const Icon = meta.icon;
              const spent = today?.[skill] ?? 0;
              const goal = goals[skill] * 60;
              const done = goal > 0 && spent >= goal;
              return (
                <div key={skill} className="flex items-center gap-3">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${meta.tile}`}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <Link href={meta.href} className="font-semibold hover:underline">
                        {meta.label}
                      </Link>
                      {editing ? (
                        <label className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={MAX_SKILL_MINUTES}
                            step={MINUTE_STEP}
                            className="input input-xs input-bordered w-16 text-right"
                            value={goals[skill]}
                            onChange={(e) => {
                              const value = Math.min(MAX_SKILL_MINUTES, Math.max(0, Number(e.target.value) || 0));
                              setGoals((g) => ({ ...g, [skill]: value }));
                              // A manual change means the learner wants to decide — stop auto-planning.
                              setPlanner((p) => ({ ...p, auto: false }));
                            }}
                            aria-label={`${meta.label} daqiqa`}
                          />
                          <span className="text-xs">daq</span>
                        </label>
                      ) : (
                        <span className="font-mono text-xs">
                          {done ? "✅ " : ""}
                          {formatDuration(spent)} / {goals[skill]} daq
                        </span>
                      )}
                    </div>
                    <progress className={`progress h-2 w-full ${done ? "progress-success" : "progress-primary"}`} value={spent} max={Math.max(goal, 1)} />
                  </div>
                </div>
              );
            })}
            {extra > 0 ? <p className="text-xs text-base-content/60">+ Mock, AI Ustoz va Xatolar daftari: {formatDuration(extra)} (umumiy vaqtga qoʻshildi)</p> : null}
          </div>
        </div>

        {editing ? (
          <div className="flex flex-wrap items-center gap-2 rounded-box bg-base-200 p-3">
            <span className="text-sm font-semibold">Tez tanlash:</span>
            {PRESET_HOURS.map((h) => (
              <button
                key={h}
                type="button"
                className="btn btn-xs btn-outline"
                onClick={() => (planner.auto ? replan(new Date(now), h * 60) : setGoals((g) => scaleGoals(g, h)))}
              >
                {formatMinutes(h * 60)}
              </button>
            ))}
            <span className="ml-auto text-sm">
              Jami: <b>{formatMinutes(goalMinutes)}</b>
            </span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 rounded-box border border-base-300 p-3">
          <span className="text-sm font-semibold">Ilovadan tashqari mashq</span>
          <span className="text-xs text-base-content/60">(ishda podkast, kitob, dars)</span>
          <select
            className="select select-xs select-bordered w-auto"
            value={offSkill}
            onChange={(e) => {
              const picked = GOAL_SKILLS.find((s) => s === e.target.value);
              if (picked) setOffSkill(picked);
            }}
            aria-label="Qaysi koʻnikma"
          >
            {GOAL_SKILLS.map((s) => (
              <option key={s} value={s}>
                {SECTIONS[s].label}
              </option>
            ))}
          </select>
          {OFF_APP_MINUTES.map((m) => (
            <button key={m} type="button" className="btn btn-xs btn-outline" onClick={() => addOffApp(m)}>
              +{m} daq
            </button>
          ))}
          {lastAdded ? (
            <span className="text-xs text-success">
              +{lastAdded.minutes} daq {SECTIONS[lastAdded.skill].label} qoʻshildi.{" "}
              <button type="button" className="link" onClick={undoOffApp}>
                Bekor qilish
              </button>
            </span>
          ) : null}
        </div>

        <div>
          <p className="mb-1 text-xs font-semibold text-base-content/60">Oxirgi 7 kun</p>
          <div className="flex h-24 items-end gap-2">
            {history.map((h, i) => {
              const met = goalSeconds > 0 && h.seconds >= goalSeconds;
              return (
                <div key={i} className="flex flex-1 flex-col items-center gap-1" title={`${formatDuration(h.seconds)}`}>
                  <div className="relative flex h-20 w-full items-end">
                    <div
                      className={`w-full rounded-t-md ${met ? "bg-success" : h.isToday ? "bg-primary" : "bg-primary/40"}`}
                      style={{ height: `${Math.max((h.seconds / maxBar) * 100, h.seconds > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                  <span className={`text-[11px] ${h.isToday ? "font-bold" : "text-base-content/60"}`}>{h.label}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-1 text-[11px] text-base-content/50">Yashil — maqsad bajarilgan kun. Taymer 3 daqiqa harakatsizlikda yoki boshqa oynaga oʻtganda toʻxtaydi.</p>
        </div>
      </div>
    </div>
  );
}
