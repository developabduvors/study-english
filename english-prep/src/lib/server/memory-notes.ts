import "server-only";
import { GRAMMAR_TOPICS, type GrammarTopic } from "@/data/grammar";
import type { MemorySync } from "@/lib/ai/schemas";

const SKILL_ORDER = ["grammar", "vocabulary", "listening", "reading", "writing", "speaking"];

function pct(stat: { correct: number; total: number } | undefined): string {
  if (!stat || stat.total === 0) return "—";
  return `${Math.round((stat.correct / stat.total) * 100)}%`;
}

function topicTitle(topic: string): string {
  return topic in GRAMMAR_TOPICS ? GRAMMAR_TOPICS[topic as GrammarTopic].title : topic;
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function weakTopicsOf(data: MemorySync, limit = 5): string[] {
  return Object.entries(data.topics)
    .filter(([, s]) => s.total >= 3)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
    .slice(0, limit)
    .map(([t, s]) => `${topicTitle(t)} (${pct(s)}, ${s.total} ta)`);
}

export function profileNote(data: MemorySync, today: string): string {
  const skills = SKILL_ORDER.map((s) => `| ${s} | ${pct(data.skills[s])} | ${data.skills[s]?.total ?? 0} |`).join("\n");
  const weak = weakTopicsOf(data);
  const mocks = data.mocks
    .slice(-8)
    .map((m) => `| ${m.date} | ${m.listening}% | ${m.reading}% | ${m.grammar}% | **${m.total}%** |`)
    .join("\n");
  return `---
tags: [english-prep, profil]
imtihon: ${data.examDate}
yangilandi: ${today}
faol_kunlar: ${data.days.length}
---

# 🎓 Oʻquvchi profili

> Bu fayl saytdan avtomatik yangilanadi. AI ustoz shu faylni oʻqib, sening darajangni biladi.

**Imtihon sanasi:** ${data.examDate}
**Faol kunlar:** ${data.days.length}
**Xatolar daftarida:** ${data.mistakes.length} ta

## Koʻnikmalar (birinchi urinishdagi aniqlik)

| Koʻnikma | Aniqlik | Javoblar |
|---|---|---|
${skills}

## Zaif mavzular
${weak.length > 0 ? weak.map((w) => `- ${w}`).join("\n") : "- Hali yetarli maʼlumot yoʻq"}

## Mock natijalari
${mocks ? `| Sana | Listening | Reading | Grammar | Jami |\n|---|---|---|---|---|\n${mocks}` : "Hali mock topshirilmagan."}

Bogʻliq: [[Xatolar]] · [[Agent xotirasi]]
`;
}

export function mistakesNote(data: MemorySync, today: string): string {
  const bySkill = new Map<string, MemorySync["mistakes"]>();
  data.mistakes.forEach((m) => bySkill.set(m.skill, [...(bySkill.get(m.skill) ?? []), m]));
  const sections = [...bySkill.entries()]
    .map(
      ([skill, list]) =>
        `## ${skill} (${list.length})\n\n| Savol | Sening javobing | Toʻgʻri |\n|---|---|---|\n${list
          .map((m) => `| ${cell(m.prompt)} | ${cell(m.yourAnswer)} | ${cell(m.correct)} |`)
          .join("\n")}`,
    )
    .join("\n\n");
  return `---
tags: [english-prep, xatolar]
yangilandi: ${today}
---

# 📕 Xatolar daftari

${sections || "Xato yoʻq 🎉"}

Bogʻliq: [[Profil]]
`;
}

function minutes(seconds: number | undefined): number {
  return Math.round((seconds ?? 0) / 60);
}

export function dailyNote(data: MemorySync, today: string): string {
  const skills = SKILL_ORDER.map((s) => `- ${s}: ${pct(data.skills[s])} (${data.skills[s]?.total ?? 0} javob)`).join("\n");
  const study = data.studyToday ?? {};
  const goals = data.goals ?? {};
  const totalMinutes = minutes(Object.values(study).reduce((a, b) => a + b, 0));
  const goalTotal = Object.values(goals).reduce((a, b) => a + b, 0);
  const goalMet = goalTotal > 0 && totalMinutes >= goalTotal;
  const timeRows = SKILL_ORDER.map((s) => {
    const spent = minutes(study[s]);
    const goal = goals[s];
    return `| ${s} | ${spent} | ${goal ?? "—"} | ${goal && spent >= goal ? "✅" : ""} |`;
  }).join("\n");
  return `---
tags: [english-prep, kundalik]
sana: ${today}
daqiqa: ${totalMinutes}
maqsad_bajarildi: ${goalMet}
---

# ${today}

## ⏱ Mashgʻulot: ${totalMinutes} / ${goalTotal || "—"} daqiqa ${goalMet ? "✅" : ""}

| Boʻlim | Daqiqa | Maqsad | |
|---|---|---|---|
${timeRows}

## Holat (oxirgi sinxronlash)
${skills}

Xatolar daftarida: ${data.mistakes.length} ta

Bogʻliq: [[Profil]]
`;
}
