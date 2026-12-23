"use client";

import { useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Table2 } from "lucide-react";
import { GRAMMAR_TOPICS, GRAMMAR_TOPIC_IDS } from "@/data/grammar";
import { topicStatus } from "@/lib/adaptive";
import { useNow } from "@/lib/hooks";
import { EMPTY_MOCKS, MOCKS_KEY, type MockResult } from "@/lib/mocks";
import { EMPTY_MISTAKES, EMPTY_PROGRESS, MISTAKES_KEY, PROGRESS_KEY, SKILL_LABELS, type Mistake, type Progress, type Skill, type Stat } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import {
  DEFAULT_GOALS,
  EMPTY_STUDY,
  GOALS_KEY,
  GOAL_SKILLS,
  STUDY_KEY,
  daySeconds,
  formatMinutes,
  localDay,
  totalGoalMinutes,
  type Goals,
  type StudyLog,
} from "@/lib/study-time";
import { EMPTY_LEARNED, EMPTY_LEARNING, LEARNED_KEY, LEARNING_KEY, type LearningWord } from "@/lib/vocab-srs";

/** Fixed categorical order: colour follows the skill, never its rank. */
const SKILL_COLOR: Record<Skill, string> = {
  grammar: "var(--series-1)",
  vocabulary: "var(--series-2)",
  listening: "var(--series-3)",
  reading: "var(--series-4)",
  writing: "var(--series-5)",
  speaking: "var(--series-6)",
};

const RANGES = [7, 14, 30] as const;
type Range = (typeof RANGES)[number];
const CHART_HEIGHT = 180;
const TOP_WORDS = 10;
const SHORT_WEEKDAYS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];

function lastDays(now: number, count: number, offset = 0): Date[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - offset - (count - 1 - i));
    return d;
  });
}

function addStats(stats: (Stat | undefined)[]): Stat {
  return stats.reduce<Stat>((a, s) => ({ correct: a.correct + (s?.correct ?? 0), total: a.total + (s?.total ?? 0) }), { correct: 0, total: 0 });
}

function pct(stat: Stat): number | null {
  return stat.total === 0 ? null : Math.round((stat.correct / stat.total) * 100);
}

function Tile({ label, value, hint }: { label: string; value: ReactNode; hint?: string }): ReactNode {
  return (
    <div className="card bg-base-100">
      <div className="card-body gap-0 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-base-content/60">{label}</p>
        <p className="text-2xl font-extrabold leading-tight">{value}</p>
        {hint ? <p className="text-xs text-base-content/60">{hint}</p> : null}
      </div>
    </div>
  );
}

function Legend(): ReactNode {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {GOAL_SKILLS.map((s) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: SKILL_COLOR[s] }} />
          {SKILL_LABELS[s]}
        </span>
      ))}
    </div>
  );
}

function StudyChart({ days, log, goalMinutes }: { days: Date[]; log: StudyLog; goalMinutes: number }): ReactNode {
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const rows = days.map((d) => {
    const day = log[localDay(d)] ?? {};
    const bySkill = GOAL_SKILLS.map((s) => (day[s] ?? 0) / 60);
    const extra = ((day.mock ?? 0) + (day.coach ?? 0) + (day.mistakes ?? 0)) / 60;
    return { date: d, bySkill, extra, total: daySeconds(day) / 60 };
  });
  const max = Math.max(goalMinutes, ...rows.map((r) => r.total), 1);
  const goalY = (goalMinutes / max) * CHART_HEIGHT;

  return (
    <div className="card bg-base-100">
      <div className="card-body gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="card-title text-base">Kunlik mashgʻulot (daqiqa)</h3>
          <button type="button" className="btn btn-ghost btn-xs gap-1" onClick={() => setAsTable((t) => !t)}>
            <Table2 className="size-3.5" /> {asTable ? "Grafik" : "Jadval"}
          </button>
        </div>
        <Legend />
        {asTable ? (
          <div className="overflow-x-auto">
            <table className="table table-xs">
              <thead>
                <tr>
                  <th>Sana</th>
                  {GOAL_SKILLS.map((s) => (
                    <th key={s}>{SKILL_LABELS[s]}</th>
                  ))}
                  <th>Boshqa</th>
                  <th>Jami</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={localDay(r.date)}>
                    <td>{localDay(r.date)}</td>
                    {r.bySkill.map((m, i) => (
                      <td key={GOAL_SKILLS[i]}>{Math.round(m)}</td>
                    ))}
                    <td>{Math.round(r.extra)}</td>
                    <td className="font-bold">{Math.round(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="relative" onMouseLeave={() => setHover(null)}>
            <div className="relative flex items-end gap-1 border-b border-base-300" style={{ height: CHART_HEIGHT }}>
              {goalMinutes > 0 ? (
                <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-base-content/30" style={{ bottom: goalY }}>
                  <span className="absolute -top-4 right-0 text-[10px] text-base-content/60">maqsad {formatMinutes(goalMinutes)}</span>
                </div>
              ) : null}
              {rows.map((r, i) => (
                <div
                  key={localDay(r.date)}
                  className="flex h-full flex-1 cursor-default flex-col justify-end"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  tabIndex={0}
                  aria-label={`${localDay(r.date)}: ${Math.round(r.total)} daqiqa`}
                >
                  {/* Segments stacked bottom-up with a 2px surface gap; rounded top only on the last one. */}
                  <div className="flex flex-col-reverse gap-[2px]">
                    {r.bySkill.map((m, si) =>
                      m > 0 ? (
                        <div
                          key={GOAL_SKILLS[si]}
                          style={{ height: Math.max((m / max) * CHART_HEIGHT - 2, 1), background: SKILL_COLOR[GOAL_SKILLS[si]] }}
                          className={`w-full ${hover !== null && hover !== i ? "opacity-40" : ""} last:rounded-t`}
                        />
                      ) : null,
                    )}
                    {r.extra > 0 ? <div style={{ height: Math.max((r.extra / max) * CHART_HEIGHT - 2, 1) }} className="w-full rounded-t bg-base-content/20" /> : null}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-1">
              {rows.map((r) => (
                <span key={localDay(r.date)} className="flex-1 text-center text-[10px] text-base-content/60">
                  {days.length <= 14 ? SHORT_WEEKDAYS[r.date.getDay()] : r.date.getDate()}
                </span>
              ))}
            </div>
            {hover !== null ? (
              <div
                className="pointer-events-none absolute top-0 z-10 w-44 rounded-lg border border-base-300 bg-base-100 p-2 text-xs shadow-lg"
                style={{ left: `min(calc(${((hover + 0.5) / rows.length) * 100}% + 8px), calc(100% - 11rem))` }}
              >
                <p className="font-bold">{localDay(rows[hover].date)}</p>
                {GOAL_SKILLS.map((s, si) => (
                  <p key={s} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <span className="size-2 rounded-sm" style={{ background: SKILL_COLOR[s] }} />
                      {SKILL_LABELS[s]}
                    </span>
                    <span>{Math.round(rows[hover].bySkill[si])} daq</span>
                  </p>
                ))}
                <p className="mt-1 flex justify-between border-t border-base-300 pt-1 font-bold">
                  <span>Jami</span>
                  <span>{Math.round(rows[hover].total)} daq</span>
                </p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function AccuracyLine({ days, progress }: { days: Date[]; progress: Progress }): ReactNode {
  const [hover, setHover] = useState<number | null>(null);
  const points = days.map((d) => {
    const stat = addStats(GOAL_SKILLS.map((s) => progress.daily?.[localDay(d)]?.[s]));
    return { date: d, value: pct(stat), total: stat.total };
  });
  const width = 600;
  const height = 160;
  const x = (i: number): number => (points.length === 1 ? width / 2 : (i / (points.length - 1)) * (width - 16) + 8);
  const y = (v: number): number => height - 8 - (v / 100) * (height - 16);
  // Break the line on days without answers instead of drawing a false trend.
  const segments: string[] = [];
  let current = "";
  points.forEach((p, i) => {
    if (p.value === null) {
      if (current) segments.push(current);
      current = "";
      return;
    }
    current += `${current ? "L" : "M"}${x(i)},${y(p.value)} `;
  });
  if (current) segments.push(current);

  return (
    <div className="card bg-base-100">
      <div className="card-body gap-2">
        <h3 className="card-title text-base">Kunlik aniqlik (birinchi urinish, %)</h3>
        <div className="relative" onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full" role="img" aria-label="Kunlik aniqlik grafigi">
            {[0, 50, 100].map((g) => (
              <g key={g}>
                <line x1={0} x2={width} y1={y(g)} y2={y(g)} className="stroke-base-300" strokeDasharray={g === 50 ? "4 4" : undefined} />
                <text x={2} y={y(g) - 3} className="fill-base-content/50 text-[11px]">
                  {g}%
                </text>
              </g>
            ))}
            {segments.map((d) => (
              <path key={d} d={d} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" />
            ))}
            {hover !== null ? <line x1={x(hover)} x2={x(hover)} y1={0} y2={height} className="stroke-base-content/30" /> : null}
            {points.map((p, i) =>
              p.value !== null ? <circle key={i} cx={x(i)} cy={y(p.value)} r={4} fill="var(--series-1)" className="stroke-base-100" strokeWidth={2} /> : null,
            )}
            {points.map((_, i) => (
              <rect key={`hit-${i}`} x={x(i) - width / points.length / 2} y={0} width={width / points.length} height={height} fill="transparent" onMouseEnter={() => setHover(i)} />
            ))}
          </svg>
          {hover !== null ? (
            <div className="pointer-events-none absolute top-0 rounded-lg border border-base-300 bg-base-100 px-2 py-1 text-xs shadow" style={{ left: `min(${(x(hover) / width) * 100}%, calc(100% - 8rem))` }}>
              <b>{localDay(points[hover].date)}</b>: {points[hover].value === null ? "mashq yoʻq" : `${points[hover].value}% (${points[hover].total} javob)`}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Analytics(): ReactNode {
  const now = useNow();
  const [range, setRange] = useState<Range>(7);
  const [log] = useStored<StudyLog>(STUDY_KEY, EMPTY_STUDY);
  const [goals] = useStored<Goals>(GOALS_KEY, DEFAULT_GOALS);
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [mistakes] = useStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const [mocks] = useStored<MockResult[]>(MOCKS_KEY, EMPTY_MOCKS);
  const [learning] = useStored<LearningWord[]>(LEARNING_KEY, EMPTY_LEARNING);
  const [learned] = useStored<string[]>(LEARNED_KEY, EMPTY_LEARNED);

  if (now === null) return <div className="card h-96 animate-pulse bg-base-100" />;

  const days = lastDays(now, range);
  const previous = lastDays(now, range, range);
  const goalMinutes = totalGoalMinutes(goals);
  const totalMinutes = days.reduce((sum, d) => sum + daySeconds(log[localDay(d)]) / 60, 0);
  const activeDays = days.filter((d) => daySeconds(log[localDay(d)]) > 0).length;
  const goalDays = days.filter((d) => goalMinutes > 0 && daySeconds(log[localDay(d)]) >= goalMinutes * 60).length;
  const rangeStat = addStats(days.flatMap((d) => GOAL_SKILLS.map((s) => progress.daily?.[localDay(d)]?.[s])));

  const skillRows = GOAL_SKILLS.map((s) => {
    const nowStat = addStats(days.map((d) => progress.daily?.[localDay(d)]?.[s]));
    const prevStat = addStats(previous.map((d) => progress.daily?.[localDay(d)]?.[s]));
    const minutes = days.reduce((sum, d) => sum + (log[localDay(d)]?.[s] ?? 0) / 60, 0);
    return { skill: s, accuracy: pct(nowStat), previous: pct(prevStat), answers: nowStat.total, minutes };
  });

  const topicRows = GRAMMAR_TOPIC_IDS.map((t) => ({ topic: t, stat: progress.topics[t] }))
    .filter((r) => r.stat && r.stat.total > 0)
    .sort((a, b) => (a.stat?.correct ?? 0) / (a.stat?.total || 1) - (b.stat?.correct ?? 0) / (b.stat?.total || 1));

  const mistakesBySkill = GOAL_SKILLS.map((s) => ({ skill: s, count: mistakes.filter((m) => m.skill === s).length }));
  const maxMistakes = Math.max(1, ...mistakesBySkill.map((m) => m.count));
  const hardestWords = [...learning].sort((a, b) => b.misses - a.misses).slice(0, TOP_WORDS);

  return (
    <div className="space-y-4">
      <div role="tablist" className="tabs tabs-box w-fit">
        {RANGES.map((r) => (
          <button key={r} type="button" role="tab" className={`tab ${range === r ? "tab-active" : ""}`} onClick={() => setRange(r)}>
            Oxirgi {r} kun
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Jami vaqt" value={formatMinutes(totalMinutes)} hint={`${activeDays} faol kun`} />
        <Tile label="Kuniga oʻrtacha" value={formatMinutes(totalMinutes / range)} hint={`maqsad ${formatMinutes(goalMinutes)}`} />
        <Tile label="Maqsad bajarilgan" value={`${goalDays}/${range}`} hint="kun" />
        <Tile label="Aniqlik" value={pct(rangeStat) === null ? "—" : `${pct(rangeStat)}%`} hint={`${rangeStat.total} ta javob`} />
        <Tile label="Soʻzlar" value={learned.length} hint={`yodlandi · ${learning.length} ta yodlanmoqda`} />
      </div>

      <StudyChart days={days} log={log} goalMinutes={goalMinutes} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card bg-base-100">
          <div className="card-body gap-3">
            <h3 className="card-title text-base">Koʻnikmalar: aniqlik va oʻzgarish</h3>
            <p className="text-xs text-base-content/60">Oldingi {range} kunga nisbatan</p>
            {skillRows.map((r) => {
              const delta = r.accuracy !== null && r.previous !== null ? r.accuracy - r.previous : null;
              const Arrow = delta === null || delta === 0 ? ArrowRight : delta > 0 ? ArrowUpRight : ArrowDownRight;
              return (
                <div key={r.skill}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <span className="size-2.5 rounded-sm" style={{ background: SKILL_COLOR[r.skill] }} />
                      {SKILL_LABELS[r.skill]}
                    </span>
                    <span className="flex items-center gap-2 text-xs">
                      <span className="text-base-content/60">{formatMinutes(r.minutes)} · {r.answers} javob</span>
                      <b>{r.accuracy === null ? "—" : `${r.accuracy}%`}</b>
                      {delta !== null ? (
                        <span className={`flex items-center ${delta > 0 ? "text-success" : delta < 0 ? "text-error" : "text-base-content/60"}`}>
                          <Arrow className="size-3.5" />
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-base-200">
                    <div className="h-2 rounded-full" style={{ width: `${r.accuracy ?? 0}%`, background: SKILL_COLOR[r.skill] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <AccuracyLine days={days} progress={progress} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card bg-base-100">
          <div className="card-body gap-2">
            <h3 className="card-title text-base">Grammar mavzulari (eng zaifi tepada)</h3>
            {topicRows.length === 0 ? <p className="text-sm text-base-content/60">Hali grammar mashqi yoʻq.</p> : null}
            <ul className="space-y-1.5">
              {topicRows.map(({ topic, stat }) => {
                const value = Math.round(((stat?.correct ?? 0) / (stat?.total || 1)) * 100);
                const status = topicStatus(stat);
                return (
                  <li key={topic} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
                    <span className="truncate">{GRAMMAR_TOPICS[topic].title}</span>
                    <span className="text-xs">
                      <b>{value}%</b> <span className="text-base-content/60">· {stat?.total}</span>
                      {status === "weak" ? " ⚠️" : status === "mastered" ? " ✅" : ""}
                    </span>
                    <div className="col-span-2 h-1.5 rounded-full bg-base-200">
                      <div className="h-1.5 rounded-full bg-[var(--series-1)]" style={{ width: `${value}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card bg-base-100">
            <div className="card-body gap-2">
              <h3 className="card-title text-base">Xatolar daftari: koʻnikma boʻyicha</h3>
              {mistakesBySkill.map((m) => (
                <div key={m.skill} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-2 text-sm">
                  <span>{SKILL_LABELS[m.skill]}</span>
                  <div className="h-2 rounded-full bg-base-200">
                    <div className="h-2 rounded-full" style={{ width: `${(m.count / maxMistakes) * 100}%`, background: SKILL_COLOR[m.skill] }} />
                  </div>
                  <span className="text-right font-bold">{m.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card bg-base-100">
            <div className="card-body gap-2">
              <h3 className="card-title text-base">Eng qiyin soʻzlar</h3>
              {hardestWords.length === 0 ? (
                <p className="text-sm text-base-content/60">Bilmagan soʻzlar roʻyxati boʻsh.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {hardestWords.map((w) => (
                    <span key={w.en} className="badge badge-soft gap-1" title={w.uz}>
                      {w.en} <span className="text-[10px] opacity-60">×{w.misses}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {mocks.length > 0 ? (
            <div className="card bg-base-100">
              <div className="card-body gap-2">
                <h3 className="card-title text-base">Mock natijalari</h3>
                <ul className="space-y-1 text-sm">
                  {mocks.slice(-8).map((m, i) => (
                    <li key={`${m.date}-${i}`} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-2">
                      <span className="text-xs text-base-content/60">{m.date}</span>
                      <div className="h-2 rounded-full bg-base-200">
                        <div className="h-2 rounded-full bg-[var(--series-1)]" style={{ width: `${m.total}%` }} />
                      </div>
                      <b className="text-right">{m.total}%</b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
