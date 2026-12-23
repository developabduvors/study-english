"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Menu, Sparkles } from "lucide-react";
import { useAiStatus } from "@/lib/ai/client";
import { isAuthPage } from "@/lib/auth/shared";
import { useNow } from "@/lib/hooks";
import { DEFAULT_SETTINGS, SETTINGS_KEY, type Settings } from "@/lib/progress";
import { NAV_GROUPS, SECTIONS } from "@/lib/skills";
import { useStored } from "@/lib/storage";
import { AccountChip } from "./auth/AccountChip";
import { MemorySync } from "./MemorySync";
import { GoalToast, StudyTracker } from "./study/StudyTracker";
import { StudyWidget } from "./study/StudyWidget";
import { AutoPlanner } from "./study/AutoPlanner";
import { VocabReminder } from "./vocabulary/VocabReminder";

const DAY_MS = 86_400_000;
const DRAWER_ID = "app-drawer";

function ExamChip(): ReactNode {
  const now = useNow();
  const [settings] = useStored<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const days = now === null ? null : Math.ceil((new Date(`${settings.examDate}T09:00:00`).getTime() - now) / DAY_MS);
  return (
    <div className="flex items-center justify-between rounded-box bg-gradient-to-br from-primary to-secondary px-4 py-2.5 text-primary-content">
      <span>
        <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Imtihongacha</span>
        <span className="block text-xs opacity-80">{settings.examDate}</span>
      </span>
      <span className="text-2xl font-extrabold">{days === null ? "…" : days > 0 ? `${days} kun` : "Bugun!"}</span>
    </div>
  );
}

function AiChip(): ReactNode {
  const status = useAiStatus();
  if (!status) return <span className="badge badge-ghost badge-sm">AI…</span>;
  return (
    <div className="flex flex-wrap gap-1">
      <span className={`badge badge-sm gap-1 ${status.provider ? "badge-success badge-soft" : "badge-ghost"}`}>
        <Sparkles className="size-3" /> {status.provider ? `AI: ${status.provider}` : "AI oʻchiq"}
      </span>
      <span className={`badge badge-sm ${status.obsidian ? "badge-info badge-soft" : "badge-ghost"}`}>{status.obsidian ? "Obsidian ✓" : "Obsidian —"}</span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }): ReactNode {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Login, signup and reset pages stand alone: no sidebar, no study trackers.
  if (isAuthPage(pathname)) {
    return <main className="grid min-h-screen place-items-center bg-base-200 p-4">{children}</main>;
  }

  return (
    <div className="drawer lg:drawer-open">
      <input id={DRAWER_ID} type="checkbox" className="drawer-toggle" checked={open} onChange={(e) => setOpen(e.target.checked)} />
      <div className="drawer-content flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-base-300 bg-base-100/85 px-3 py-2 backdrop-blur lg:hidden">
          <label htmlFor={DRAWER_ID} className="btn btn-ghost btn-square" aria-label="Menyu">
            <Menu className="size-5" />
          </label>
          <Link href="/" className="text-lg font-extrabold">
            <span className="text-gradient">English</span> Prep
          </Link>
          <span className="ml-auto">
            <StudyWidget compact />
          </span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        <footer className="pb-6 text-center text-xs text-base-content/50">Har kuni ozgina — dekabrda natija boʻladi 💪</footer>
      </div>

      <div className="drawer-side z-30">
        <label htmlFor={DRAWER_ID} aria-label="Menyuni yopish" className="drawer-overlay" />
        <aside className="flex min-h-full w-64 flex-col gap-3 border-r border-base-300 bg-base-100 p-4">
          <Link href="/" className="flex items-center gap-3 px-2 py-1" onClick={() => setOpen(false)}>
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-lg font-black text-primary-content">E</span>
            <span>
              <span className="block text-lg font-extrabold leading-tight">English Prep</span>
              <span className="block text-xs text-base-content/60">Elementary → IELTS</span>
            </span>
          </Link>

          <nav className="flex flex-col gap-3">
            {NAV_GROUPS.map((group) => (
              <div key={group.title || "main"}>
                {group.title ? <p className="px-3 pb-1 text-xs font-bold uppercase tracking-wider text-base-content/40">{group.title}</p> : null}
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((key) => {
                    const section = SECTIONS[key];
                    const Icon = section.icon;
                    const active = pathname === section.href;
                    return (
                      <li key={key}>
                        <Link
                          href={section.href}
                          onClick={() => setOpen(false)}
                          className={`flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${active ? "bg-base-200 text-base-content" : "text-base-content/70 hover:bg-base-200/70 hover:text-base-content"}`}
                        >
                          <span className={`grid size-7 place-items-center rounded-lg ${section.tile}`}>
                            <Icon className="size-4" />
                          </span>
                          {section.label}
                          {active ? <span className="ml-auto size-1.5 rounded-full bg-primary" /> : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-auto flex flex-col gap-3">
            <StudyWidget />
            <ExamChip />
            <AiChip />
            <AccountChip />
          </div>
        </aside>
      </div>
      <MemorySync />
      <StudyTracker />
      <GoalToast />
      <AutoPlanner />
      <VocabReminder />
    </div>
  );
}
