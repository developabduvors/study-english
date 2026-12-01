import { GRAMMAR_TOPICS, GRAMMAR_TOPIC_IDS, type GrammarTopic } from "@/data/grammar";
import type { Mistake, Progress, Skill, Stat } from "./progress";
import { GOAL_SKILLS, type Goals } from "./study-time";

export type Level = "unknown" | "weak" | "ok" | "strong";
export type PlanMode = "start" | "balanced" | "focus" | "foundation";

export interface SkillAssessment {
  skill: Skill;
  accuracy: number | null;
  answers: number;
  level: Level;
  mistakes: number;
}

export interface StudyPlan {
  mode: PlanMode;
  goals: Goals;
  focus: Skill[];
  reasonsUz: string[];
}

const RECENT_DAYS = 7;
const MIN_ANSWERS = 5;
const WEAK_BELOW = 60;
const STRONG_FROM = 80;
const FOUNDATION_BELOW = 50;
const MIN_MINUTES = 10;
const STEP = 5;
const UNKNOWN_WEIGHT = 0.7;
const MISTAKE_WEIGHT = 0.02;
const MAX_MISTAKE_BONUS = 0.3;
/** In foundation mode grammar and vocabulary are the base everything else stands on. */
const FOUNDATION_BOOST: Partial<Record<Skill, number>> = { grammar: 1.6, vocabulary: 1.4 };

const SKILL_UZ: Record<Skill, string> = {
  grammar: "Grammar",
  vocabulary: "Lugʻat",
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  speaking: "Speaking",
};

function sum(stats: (Stat | undefined)[]): Stat {
  return stats.reduce<Stat>((acc, s) => ({ correct: acc.correct + (s?.correct ?? 0), total: acc.total + (s?.total ?? 0) }), { correct: 0, total: 0 });
}

function recentStat(progress: Progress, skill: Skill, now: Date): Stat {
  const days = Array.from({ length: RECENT_DAYS }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  return sum(days.map((d) => progress.daily?.[d]?.[skill]));
}

/** Recent results when there are enough of them, otherwise all-time. */
export function assessSkills(progress: Progress, mistakes: Mistake[], now: Date): SkillAssessment[] {
  return GOAL_SKILLS.map((skill) => {
    const recent = recentStat(progress, skill, now);
    const stat = recent.total >= MIN_ANSWERS ? recent : (progress.skills[skill] ?? { correct: 0, total: 0 });
    const accuracy = stat.total >= MIN_ANSWERS ? Math.round((stat.correct / stat.total) * 100) : null;
    const level: Level = accuracy === null ? "unknown" : accuracy < WEAK_BELOW ? "weak" : accuracy >= STRONG_FROM ? "strong" : "ok";
    return { skill, accuracy, answers: stat.total, level, mistakes: mistakes.filter((m) => m.skill === skill).length };
  });
}

function weightOf(a: SkillAssessment): number {
  const base = a.accuracy === null ? UNKNOWN_WEIGHT : Math.min(1, Math.max(0.15, 1 - a.accuracy / 100));
  return base + Math.min(MAX_MISTAKE_BONUS, a.mistakes * MISTAKE_WEIGHT);
}

/** Splits the daily minutes: weaker skills get more time, every skill keeps a minimum. */
function allocate(weights: Record<Skill, number>, totalMinutes: number): Goals {
  const skills = [...GOAL_SKILLS];
  const free = Math.max(0, totalMinutes - MIN_MINUTES * skills.length);
  const weightSum = skills.reduce((s, k) => s + weights[k], 0) || 1;
  const goals = {} as Goals;
  skills.forEach((k) => {
    goals[k] = MIN_MINUTES + Math.round(((free * weights[k]) / weightSum) / STEP) * STEP;
  });
  // Put the rounding difference on the heaviest skill so the total stays exact.
  const diff = totalMinutes - skills.reduce((s, k) => s + goals[k], 0);
  const heaviest = skills.reduce((a, b) => (weights[b] > weights[a] ? b : a));
  goals[heaviest] = Math.max(MIN_MINUTES, goals[heaviest] + diff);
  return goals;
}

export function buildPlan(assessments: SkillAssessment[], totalMinutes: number): StudyPlan {
  const known = assessments.filter((a) => a.accuracy !== null);
  const weak = assessments.filter((a) => a.level === "weak");
  const weights = Object.fromEntries(assessments.map((a) => [a.skill, weightOf(a)])) as Record<Skill, number>;
  const reasonsUz: string[] = [];

  let mode: PlanMode;
  if (known.length < 2) {
    mode = "start";
    reasonsUz.push("Hali maʼlumot kam — vaqt teng taqsimlandi. Har boʻlimda biroz mashq qil, keyin agent rejani sening natijangga moslaydi.");
  } else if (known.length >= 3 && known.filter((a) => (a.accuracy ?? 0) < FOUNDATION_BELOW).length >= Math.ceil(known.length * 0.6)) {
    mode = "foundation";
    Object.entries(FOUNDATION_BOOST).forEach(([skill, boost]) => {
      weights[skill as Skill] *= boost ?? 1;
    });
    reasonsUz.push("Koʻp koʻnikmalar 50% dan past — asosdan boshlaymiz: Grammar va Lugʻatga koʻproq vaqt. “Agent darslar” boʻlimida mavzularni tartib bilan oʻtamiz.");
  } else if (weak.length > 0) {
    mode = "focus";
    reasonsUz.push(`Zaif joylar: ${weak.map((w) => `${SKILL_UZ[w.skill]} (${w.accuracy}%)`).join(", ")} — ularga koʻproq vaqt ajratildi.`);
  } else {
    mode = "balanced";
    reasonsUz.push("Natijalar yaxshi — vaqt muvozanatli, sal pastroq koʻnikmaga biroz koʻproq.");
  }

  const strong = assessments.filter((a) => a.level === "strong");
  if (strong.length > 0 && mode !== "start") {
    reasonsUz.push(`Kuchli: ${strong.map((s) => SKILL_UZ[s.skill]).join(", ")} — kamroq vaqt, lekin unutmaslik uchun har kuni kamida ${MIN_MINUTES} daqiqa.`);
  }
  const untested = assessments.filter((a) => a.accuracy === null && known.length >= 2);
  if (untested.length > 0) reasonsUz.push(`Hali sinalmagan: ${untested.map((u) => SKILL_UZ[u.skill]).join(", ")} — oʻrtacha vaqt berildi.`);

  const goals = mode === "start" ? allocate(Object.fromEntries(GOAL_SKILLS.map((s) => [s, 1])) as Record<Skill, number>, totalMinutes) : allocate(weights, totalMinutes);
  const focus = [...assessments].sort((a, b) => weights[b.skill] - weights[a.skill]).slice(0, 2).map((a) => a.skill);
  return { mode, goals, focus, reasonsUz };
}

// ---------- Grammar curriculum for agent lessons ----------

export type TopicStatus = "new" | "learning" | "weak" | "mastered";

const MASTERED_AT = 80;
const MASTERED_MIN = 8;

export function topicStatus(stat: Stat | undefined): TopicStatus {
  if (!stat || stat.total === 0) return "new";
  const accuracy = (stat.correct / stat.total) * 100;
  if (stat.total >= MASTERED_MIN && accuracy >= MASTERED_AT) return "mastered";
  if (stat.total >= 3 && accuracy < WEAK_BELOW) return "weak";
  return "learning";
}

/**
 * Next lesson: in foundation mode go through the syllabus in order;
 * otherwise fix the weakest topic first, then continue with new topics.
 */
export function recommendTopic(progress: Progress, mode: PlanMode, completed: Record<string, unknown>): GrammarTopic {
  const statusOf = (t: GrammarTopic): TopicStatus => topicStatus(progress.topics[t]);
  if (mode === "foundation") {
    return GRAMMAR_TOPIC_IDS.find((t) => statusOf(t) !== "mastered" && !(t in completed)) ?? GRAMMAR_TOPIC_IDS.find((t) => statusOf(t) !== "mastered") ?? GRAMMAR_TOPIC_IDS[0];
  }
  const weak = GRAMMAR_TOPIC_IDS.filter((t) => statusOf(t) === "weak").sort((a, b) => {
    const sa = progress.topics[a];
    const sb = progress.topics[b];
    return sa.correct / sa.total - sb.correct / sb.total;
  });
  if (weak.length > 0) return weak[0];
  return GRAMMAR_TOPIC_IDS.find((t) => statusOf(t) === "new" && !(t in completed)) ?? GRAMMAR_TOPIC_IDS.find((t) => statusOf(t) !== "mastered") ?? GRAMMAR_TOPIC_IDS[0];
}

export function topicTitle(topic: GrammarTopic): string {
  return GRAMMAR_TOPICS[topic].title;
}
