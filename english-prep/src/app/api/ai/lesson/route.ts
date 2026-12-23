import { GRAMMAR_TOPICS } from "@/data/grammar";
import { TEACHER_CONTEXT } from "@/data/teacher";
import { generatedChoiceSchema, lessonRequestSchema, lessonSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { LlmError, generateStructured } from "@/lib/server/llm";
import { memoryRoot, safeFileName, writeNote } from "@/lib/server/obsidian";

const MIN_PRACTICE = 4;

const TEACHER_SYSTEM = `You are a brilliant, warm English teacher for an Uzbek teenager (A2 / pre-IELTS) who failed an Elementary exam.
Your lessons are UNFORGETTABLE: you explain grammar through real-life situations from Uzbekistan (bazaar, plov, family, school, Tashkent metro, football, phones, weddings, Navruz),
short funny stories, vivid images and memory tricks — never dry textbook sentences.
All explanations are in Uzbek (Latin script); English examples are natural and short (A2).
Practice questions must make the learner THINK: realistic distractors based on typical Uzbek learners' mistakes. Reply with JSON only.

${TEACHER_CONTEXT}`;

export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, lessonRequestSchema);
  if (!body.ok) return body.response;
  const { topic, foundation, mistakes } = body.data;
  const info = GRAMMAR_TOPICS[topic];

  try {
    const raw = await generateStructured(
      lessonSchema,
      TEACHER_SYSTEM,
      `Teach the grammar topic "${info.title}" (formula: ${info.formula}).
${foundation ? "The learner is weak in almost everything: start from zero, very simple words, one idea at a time, lots of encouragement." : "The learner already knows a little but makes mistakes in this topic."}
${mistakes.length > 0 ? `The learner's real mistakes in this topic (address them directly):\n${mistakes.map((m) => `- ${m}`).join("\n")}` : ""}

Return JSON:
{"title": "catchy lesson title",
 "storyUz": "a short real-life situation/story (Uzbekistan) that SHOWS why this grammar is needed — the hook",
 "ruleUz": "the rule explained simply, step by step",
 "formula": "${info.formula}" or a simpler version,
 "examples": [{"en": "memorable real-life sentence", "uz": "translation", "noteUz": "why this form is used here"}] (5 examples, from daily life, funny or vivid),
 "memoryTrickUz": "a mnemonic / image / rhyme that makes the rule impossible to forget",
 "mistakes": [{"wrong": "typical Uzbek learner mistake", "right": "correct version", "whyUz": "short reason"}] (3),
 "practice": [{"topic": "${topic}", "sentence": "one sentence with exactly one ___", "options": ["4 options"], "answer": "correct option copied exactly", "explainUz": "why"}] (6, from easy to harder),
 "summaryUz": "3-line summary to remember"}`,
      0.8,
    );

    const practice = raw.practice.flatMap((item) => {
      const parsed = generatedChoiceSchema.safeParse(item);
      return parsed.success && parsed.data.topic === topic ? [parsed.data] : [];
    });
    if (practice.length < MIN_PRACTICE) throw new LlmError("AI dars mashqlarini notoʻgʻri yozdi. Qayta urin.", 502);
    const lesson = { ...raw, practice };

    if (memoryRoot()) {
      const note = `---
tags: [english-prep, dars]
mavzu: ${topic}
sana: ${new Date().toISOString().slice(0, 10)}
---

# 📘 ${lesson.title}

## Hikoya
${lesson.storyUz}

## Qoida
${lesson.ruleUz}

\`${lesson.formula}\`

## Misollar
${lesson.examples.map((e) => `- **${e.en}** — ${e.uz} _(${e.noteUz})_`).join("\n")}

## 🧠 Eslab qolish usuli
${lesson.memoryTrickUz}

## Koʻp uchraydigan xatolar
${lesson.mistakes.map((m) => `- ❌ ${m.wrong} → ✅ ${m.right} — ${m.whyUz}`).join("\n")}

## Xulosa
${lesson.summaryUz}

Bogʻliq: [[Profil]]
`;
      await writeNote(`Darslar/${safeFileName(info.title)}.md`, note);
    }
    return Response.json(lesson);
  } catch (error) {
    return handleError(error);
  }
}
