import type { CSSProperties, ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, XCircle } from "lucide-react";
import { SECTIONS, type SectionKey } from "@/lib/skills";
import { charDiff, formatSeconds } from "@/lib/text";

export function PageHeader({ section, title, subtitle }: { section: SectionKey; title?: string; subtitle: string }): ReactNode {
  const meta = SECTIONS[section];
  const Icon = meta.icon;
  return (
    <header className={`relative mb-6 overflow-hidden rounded-box bg-gradient-to-br ${meta.gradient} p-6 text-white shadow-lg sm:p-8`}>
      <div className="absolute -right-10 -top-10 size-48 rounded-full bg-white/10 blur-2xl" aria-hidden />
      <div className="absolute -bottom-16 right-24 size-40 rounded-full bg-black/10 blur-2xl" aria-hidden />
      <Icon className="absolute -bottom-4 right-4 size-32 text-white/15" aria-hidden />
      <div className="relative flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20 backdrop-blur">
          <Icon className="size-7" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title ?? meta.label}</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/85 sm:text-base">{subtitle}</p>
        </div>
      </div>
    </header>
  );
}

export function TimerBadge({ seconds, warnAt = 30 }: { seconds: number; warnAt?: number }): ReactNode {
  const tone = seconds <= warnAt ? "badge-error animate-pulse" : "badge-neutral";
  return <span className={`badge badge-lg font-mono font-semibold ${tone}`}>⏱ {formatSeconds(seconds)}</span>;
}

/** Shows letter by letter where the learner's spelling differs. */
export function SpellingDiff({ expected, actual }: { expected: string; actual: string }): ReactNode {
  const parts = charDiff(expected, actual);
  return (
    <span className="font-mono text-lg tracking-wide">
      {parts.map((part, index) => {
        if (part.kind === "ok") return <span key={index}>{part.char}</span>;
        if (part.kind === "missing") {
          return (
            <span key={index} className="rounded bg-success/30 px-px text-success underline" title="Tushib qolgan harf">
              {part.char}
            </span>
          );
        }
        return (
          <span key={index} className="rounded bg-error/30 px-px text-error line-through" title="Ortiqcha / notoʻgʻri harf">
            {part.char}
          </span>
        );
      })}
    </span>
  );
}

const FEEDBACK_ICON = { success: CheckCircle2, error: XCircle, info: Info, warning: TriangleAlert } as const;

export function Feedback({ tone, children }: { tone: "success" | "error" | "info" | "warning"; children: ReactNode }): ReactNode {
  const toneClass = {
    success: "alert-success",
    error: "alert-error",
    info: "alert-info",
    warning: "alert-warning",
  }[tone];
  const Icon = FEEDBACK_ICON[tone];
  return (
    <div role="status" className={`alert ${toneClass} alert-soft mt-3 items-start text-sm`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }): ReactNode {
  return (
    <div className="stat">
      <div className="stat-title">{label}</div>
      <div className="stat-value text-2xl">{value}</div>
      {hint ? <div className="stat-desc">{hint}</div> : null}
    </div>
  );
}

export interface SummaryProps {
  score: number;
  correct: number;
  total: number;
  onRestart: () => void;
  children?: ReactNode;
}

export function GameSummary({ score, correct, total, onRestart, children }: SummaryProps): ReactNode {
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
  const verdict =
    accuracy >= 85 ? "Zoʻr! Imtihon darajasidasan 💪" : accuracy >= 60 ? "Yomon emas, lekin xatolar ustida ishla." : "Bu mavzuni qayta takrorlash kerak. Qoidani oʻqib, yana urin.";
  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body items-center text-center">
        <div
          className={`radial-progress ${accuracy >= 85 ? "text-success" : accuracy >= 60 ? "text-warning" : "text-error"}`}
          style={{ "--value": accuracy, "--size": "7rem", "--thickness": "0.6rem" } as CSSProperties}
          role="progressbar"
          aria-valuenow={accuracy}
        >
          <span className="text-2xl font-extrabold text-base-content">{accuracy}%</span>
        </div>
        <h2 className="card-title mt-2 text-2xl">Natija</h2>
        <div className="flex flex-wrap justify-center gap-2">
          <span className="badge badge-lg badge-primary badge-soft">⭐ {score} ball</span>
          <span className="badge badge-lg badge-soft">
            Birinchi urinishda: {correct}/{total}
          </span>
        </div>
        <p className="mt-2">{verdict}</p>
        {children}
        <button type="button" className="btn btn-primary mt-2" onClick={onRestart}>
          Yana oʻynash
        </button>
      </div>
    </div>
  );
}

export function IntroCard({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }): ReactNode {
  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-3">
        <h2 className="card-title text-xl">{title}</h2>
        <div className="text-base-content/80">{children}</div>
        <div className="flex flex-wrap gap-2">{action}</div>
      </div>
    </div>
  );
}
