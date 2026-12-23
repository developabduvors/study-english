"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, Bot, CalendarDays, Flame, NotebookText, Target } from "lucide-react";
import { GRAMMAR_TOPICS, type GrammarTopic } from "@/data/grammar";
import { useNow } from "@/lib/hooks";
import { EMPTY_MOCKS, MOCKS_KEY, type MockResult } from "@/lib/mocks";
import {
  DEFAULT_SETTINGS,
  EMPTY_MISTAKES,
  EMPTY_PROGRESS,
  MISTAKES_KEY,
  PROGRESS_KEY,
  SETTINGS_KEY,
  SKILLS,
  currentStreak,
  percent,
  type Mistake,
  type Progress,
  type Settings,
  type Skill,
} from "@/lib/progress";
import { SECTIONS } from "@/lib/skills";
import { useStored } from "@/lib/storage";
import { StudyToday } from "./study/StudyToday";

const DAY_MS = 86_400_000;
const MIN_ATTEMPTS_FOR_WEAKNESS = 3;
const PLAN_DAYS_TOTAL = 60;

const SKILL_TASKS: Record<Skill, string> = {
  grammar: "Tense Race + Error Hunter — zaif mavzuda (15 daq)",
  vocabulary: "Ustoz unitlaridan 20 ta soʻz: yozish + eshit-yoz diktanti",
  listening: "20 ta raqam/spelling diktanti + 1 ta forma, imtihon rejimida",
  reading: "1 ta matn vaqt bilan (12 daq)",
  writing: "5 ta “Oʻz gaping” + 1 ta email, AI tekshiruvi bilan",
  speaking: "5 ta bogʻlash + 1 ta cue card, ovoz chiqarib",
};

function weakestSkill(progress: Progress): Skill {
  return SKILLS.map((skill) => {
    const stat = progress.skills[skill] ?? { correct: 0, total: 0 };
    // Untouched skills count as weakest so they get practised.
    return { skill, value: stat.total === 0 ? -1 : percent(stat) };
  }).sort((a, b) => a.value - b.value)[0].skill;
}

function greeting(now: number | null): string {
  if (now === null) return "Salom!";
  const hour = new Date(now).getHours();
  if (hour < 11) return "Xayrli tong! ☀️";
  if (hour < 18) return "Salom! 👋";
  return "Xayrli kech! 🌙";
}

export function Dashboard(): ReactNode {
  const now = useNow();
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [mistakes] = useStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const [settings, setSettings] = useStored<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const [mocks] = useStored<MockResult[]>(MOCKS_KEY, EMPTY_MOCKS);

  const daysLeft = now === null ? null : Math.ceil((new Date(`${settings.examDate}T09:00:00`).getTime() - now) / DAY_MS);
  const streak = now === null ? 0 : currentStreak(progress.days, new Date(now));
  const weak = weakestSkill(progress);
  const ringValue = daysLeft === null ? 0 : Math.max(0, Math.min(100, Math.round((1 - daysLeft / PLAN_DAYS_TOTAL) * 100)));

  const weakTopics = (Object.entries(progress.topics) as [string, { correct: number; total: number }][])
    .filter(([topic, stat]) => topic in GRAMMAR_TOPICS && stat.total >= MIN_ATTEMPTS_FOR_WEAKNESS)
    .sort((a, b) => percent(a[1]) - percent(b[1]))
    .slice(0, 4);

  const plan: { href: string; label: string; task: string; highlight?: boolean }[] = [];
  if (mistakes.length > 0) plan.push({ href: "/mistakes", label: "Xatolar", task: `10 ta takrorlash — ${mistakes.length} ta xato kutmoqda` });
  plan.push({ href: SECTIONS[weak].href, label: SECTIONS[weak].label, task: SKILL_TASKS[weak], highlight: true });
  SKILLS.filter((s) => s !== weak)
    .slice(0, 2)
    .forEach((s) => plan.push({ href: SECTIONS[s].href, label: SECTIONS[s].label, task: SKILL_TASKS[s] }));
  plan.push({ href: "/mock", label: "Mock", task: daysLeft !== null && daysLeft <= 14 ? "Yangi mock variant (har 2 kunda)" : "Haftada 1 marta yangi mock variant" });

  const lastMock = mocks.at(-1);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-box bg-gradient-to-br from-primary via-primary to-secondary p-6 text-primary-content shadow-xl sm:p-8">
        <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider opacity-80">{greeting(now)}</p>
            <h1 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">Bugun ham bir qadam oldinga.</h1>
            <p className="mt-2 max-w-xl opacity-85">
              Eng zaif tomoning hozir — <b>{SECTIONS[weak].label}</b>. Rejadagi birinchi ishdan boshla, AI ustoz esa yoningda.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href={SECTIONS[weak].href} className="btn bg-white text-primary hover:bg-white/90">
                Boshlash <ArrowRight className="size-4" />
              </Link>
              <Link href="/coach" className="btn btn-ghost border-white/30 text-white hover:bg-white/15">
                <Bot className="size-4" /> AI Ustoz
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div
              className="radial-progress border-4 border-white/10 bg-white/10 text-white"
              style={{ "--value": ringValue, "--size": "8.5rem", "--thickness": "0.55rem" } as CSSProperties}
              role="progressbar"
              aria-valuenow={ringValue}
            >
              <span className="text-center leading-tight">
                <span className="block text-3xl font-extrabold">{daysLeft === null ? "…" : Math.max(daysLeft, 0)}</span>
                <span className="text-xs opacity-80">kun qoldi</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick stats */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card bg-base-100">
          <div className="card-body flex-row items-center gap-4 p-5">
            <span className="grid size-12 place-items-center rounded-2xl bg-orange-500/15 text-orange-500">
              <Flame className="size-6" />
            </span>
            <div>
              <p className="text-3xl font-extrabold">{streak}</p>
              <p className="text-sm text-base-content/60">kun ketma-ket</p>
            </div>
          </div>
        </div>
        <Link href="/mistakes" className="card bg-base-100 transition hover:-translate-y-0.5">
          <div className="card-body flex-row items-center gap-4 p-5">
            <span className="grid size-12 place-items-center rounded-2xl bg-red-500/15 text-red-500">
              <NotebookText className="size-6" />
            </span>
            <div>
              <p className="text-3xl font-extrabold">{mistakes.length}</p>
              <p className="text-sm text-base-content/60">xato takrorlashni kutmoqda</p>
            </div>
          </div>
        </Link>
        <div className="card bg-base-100">
          <div className="card-body flex-row items-center gap-4 p-5">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
              <CalendarDays className="size-6" />
            </span>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-base-content/60">Imtihon sanasi</span>
              <input
                type="date"
                className="input input-sm input-bordered"
                value={settings.examDate}
                onChange={(e) => setSettings((s) => ({ ...s, examDate: e.target.value }))}
              />
            </label>
          </div>
        </div>
      </section>

      <StudyToday />

      {/* Skills */}
      <section>
        <h2 className="mb-3 text-lg font-bold">Koʻnikmalar</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {SKILLS.map((skill) => {
            const meta = SECTIONS[skill];
            const Icon = meta.icon;
            const stat = progress.skills[skill] ?? { correct: 0, total: 0 };
            const value = percent(stat);
            return (
              <Link key={skill} href={meta.href} className="card group bg-base-100 transition hover:-translate-y-1">
                <div className="card-body gap-3 p-4">
                  <span className={`grid size-11 place-items-center rounded-xl ${meta.tile}`}>
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-bold">{meta.label}</p>
                    <p className="text-xs text-base-content/60">{stat.total === 0 ? "hali boshlanmagan" : `${stat.total} ta javob`}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <progress
                      className={`progress h-2 flex-1 ${value >= 75 ? "progress-success" : value >= 50 ? "progress-warning" : "progress-error"}`}
                      value={stat.total === 0 ? 0 : value}
                      max={100}
                    />
                    <span className="text-sm font-bold">{stat.total === 0 ? "—" : `${value}%`}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-5">
        {/* Plan */}
        <div className="card bg-base-100 lg:col-span-3">
          <div className="card-body">
            <h2 className="card-title">✅ Bugungi reja <span className="badge badge-ghost">~60 daqiqa</span></h2>
            <ol className="mt-1 space-y-2">
              {plan.map((item, i) => (
                <li key={item.task}>
                  <Link
                    href={item.href}
                    className={`group flex items-center gap-3 rounded-xl border p-3 transition ${item.highlight ? "border-warning/50 bg-warning/10" : "border-base-300 hover:bg-base-200"}`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-base-200 text-sm font-bold">{i + 1}</span>
                    <span className="flex-1">
                      <span className="block text-sm font-bold">{item.highlight ? `⚠️ ${item.label} — eng zaif` : item.label}</span>
                      <span className="block text-sm text-base-content/70">{item.task}</span>
                    </span>
                    <ArrowRight className="size-4 opacity-40 transition group-hover:translate-x-1 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="card bg-base-100">
            <div className="card-body">
              <h2 className="card-title">🎯 Zaif grammatika</h2>
              {weakTopics.length === 0 ? (
                <p className="text-sm text-base-content/60">Grammar oʻyinlarini oʻyna — zaif mavzularing shu yerda chiqadi.</p>
              ) : (
                <ul className="space-y-2">
                  {weakTopics.map(([topic, stat]) => (
                    <li key={topic}>
                      <div className="flex justify-between text-sm">
                        <span>{GRAMMAR_TOPICS[topic as GrammarTopic].title}</span>
                        <span className="font-bold">{percent(stat)}%</span>
                      </div>
                      <progress className="progress progress-error h-1.5 w-full" value={percent(stat)} max={100} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card bg-base-100">
            <div className="card-body">
              <h2 className="card-title">
                <Target className="size-5 text-indigo-500" /> Oxirgi mock
              </h2>
              {lastMock ? (
                <>
                  <p className="text-4xl font-extrabold">{lastMock.total}%</p>
                  <p className="text-sm text-base-content/60">
                    {lastMock.date} · L {lastMock.listening}% · R {lastMock.reading}% · G {lastMock.grammar}%
                  </p>
                  {mocks.length > 1 ? (
                    <div className="mt-2 flex h-12 items-end gap-1">
                      {mocks.slice(-10).map((m, i) => (
                        <div key={`${m.date}-${i}`} className="flex-1 rounded-t bg-indigo-500/70" style={{ height: `${Math.max(m.total, 4)}%` }} title={`${m.date}: ${m.total}%`} />
                      ))}
                    </div>
                  ) : null}
                </>
              ) : (
                <Link href="/mock" className="btn btn-primary btn-sm w-fit">
                  Birinchi mockni topshirish
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
