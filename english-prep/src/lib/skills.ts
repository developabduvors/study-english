import {
  BookMarked,
  BookOpenText,
  Bot,
  Brain,
  ChartColumn,
  GraduationCap,
  Headphones,
  House,
  Mic,
  NotebookPen,
  NotebookText,
  SpellCheck,
  Target,
  type LucideIcon,
} from "lucide-react";

export type SectionKey = "home" | "grammar" | "murphy" | "vocabulary" | "listening" | "reading" | "writing" | "speaking" | "mock" | "coach" | "mistakes" | "lessons" | "analytics";

export interface Section {
  key: SectionKey;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Icon tile: background + text colour. */
  tile: string;
  /** Header banner gradient. */
  gradient: string;
}

export const SECTIONS: Record<SectionKey, Section> = {
  home: { key: "home", href: "/", label: "Bosh sahifa", icon: House, tile: "bg-primary/12 text-primary", gradient: "from-primary to-secondary" },
  grammar: { key: "grammar", href: "/grammar", label: "Grammar", icon: Brain, tile: "bg-violet-500/12 text-violet-600 dark:text-violet-300", gradient: "from-violet-600 to-fuchsia-500" },
  murphy: { key: "murphy", href: "/murphy", label: "Blue Murphy", icon: BookMarked, tile: "bg-blue-500/12 text-blue-600 dark:text-blue-300", gradient: "from-blue-700 to-sky-500" },
  vocabulary: { key: "vocabulary", href: "/vocabulary", label: "Lugʻat", icon: SpellCheck, tile: "bg-lime-500/15 text-lime-700 dark:text-lime-300", gradient: "from-lime-600 to-emerald-500" },
  listening: { key: "listening", href: "/listening", label: "Listening", icon: Headphones, tile: "bg-sky-500/12 text-sky-600 dark:text-sky-300", gradient: "from-sky-600 to-cyan-400" },
  reading: { key: "reading", href: "/reading", label: "Reading", icon: BookOpenText, tile: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300", gradient: "from-emerald-600 to-teal-400" },
  writing: { key: "writing", href: "/writing", label: "Writing", icon: NotebookPen, tile: "bg-amber-500/15 text-amber-600 dark:text-amber-300", gradient: "from-amber-500 to-orange-400" },
  speaking: { key: "speaking", href: "/speaking", label: "Speaking", icon: Mic, tile: "bg-rose-500/12 text-rose-600 dark:text-rose-300", gradient: "from-rose-600 to-pink-400" },
  mock: { key: "mock", href: "/mock", label: "Mock imtihon", icon: Target, tile: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300", gradient: "from-indigo-600 to-blue-500" },
  coach: { key: "coach", href: "/coach", label: "AI Ustoz", icon: Bot, tile: "bg-teal-500/12 text-teal-600 dark:text-teal-300", gradient: "from-teal-600 to-emerald-400" },
  lessons: { key: "lessons", href: "/lessons", label: "Agent darslar", icon: GraduationCap, tile: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300", gradient: "from-cyan-600 to-teal-500" },
  analytics: { key: "analytics", href: "/analytics", label: "Analitika", icon: ChartColumn, tile: "bg-blue-500/12 text-blue-700 dark:text-blue-300", gradient: "from-blue-600 to-indigo-500" },
  mistakes: { key: "mistakes", href: "/mistakes", label: "Xatolar daftari", icon: NotebookText, tile: "bg-red-500/12 text-red-600 dark:text-red-300", gradient: "from-red-600 to-orange-400" },
};

export const NAV_GROUPS: { title: string; items: SectionKey[] }[] = [
  { title: "", items: ["home"] },
  { title: "Koʻnikmalar", items: ["grammar", "murphy", "vocabulary", "listening", "reading", "writing", "speaking"] },
  { title: "Imtihon", items: ["mock", "mistakes"] },
  { title: "Agent", items: ["lessons", "coach", "analytics"] },
];
