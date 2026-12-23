import "server-only";
import { z } from "zod";
import { GRAMMAR_TOPICS, GRAMMAR_TOPIC_IDS, type GrammarTopic } from "@/data/grammar";
import {
  generatedChoiceSchema,
  generatedCueCardSchema,
  generatedErrorSchema,
  generatedFormSchema,
  generatedPassageSchema,
  generatedWritingTaskSchema,
  modelAnswerSchema,
  quizItemSchema,
  type CefrLevel,
  type GenerateRequest,
} from "@/lib/ai/schemas";
import { TEACHER_CONTEXT } from "@/data/teacher";
import { bankKey, saveToDiskBank, takeFromDiskBank, type BankKind } from "./disk-bank";
import { LlmError, generateStructured } from "./llm";

const BASE_SYSTEM = `You write exam practice material for an Uzbek teenager preparing for an Elementary (CEFR A2) English exam and later IELTS.
Rules:
- English content must be natural, correct British English at A2 level (short sentences, common words), unless the task names another CEFR level.
- All explanations for the learner ("...Uz" fields) are in Uzbek (Latin script), short and clear.
- Never put the answer inside a hint or explanation meant to be shown before answering.
- Make it realistic and moderately challenging, NOT easy: use plausible distractors that target typical mistakes of Uzbek learners.
- Reply with JSON only.

${TEACHER_CONTEXT}`;

const THEMES = [
  "school life", "family", "food and cooking", "sport", "travel", "shopping", "weather", "hobbies", "technology",
  "jobs", "health", "animals", "city life", "holidays and festivals", "friends", "music and films", "transport", "nature",
];

// Reading needs far more variety than the short grammar themes, so passages don't repeat.
const READING_THEMES = [
  ...THEMES, "a strange hobby", "a famous inventor", "street food around the world", "a library that changed a town", "living without a phone for a week",
  "plastic waste and new ideas to stop it", "a young chef", "space travel for tourists", "an unusual school", "a museum at night", "learning a language online",
  "a city that bans cars", "volunteering", "a lost dog that came home", "sleep and teenagers", "the history of biscuits", "a mountain village",
  "robots at work", "a football fan's journey", "a family business", "saving money as a student", "a festival in another country", "an online friendship",
  "a day in the life of a nurse", "climate and farmers", "a talented grandmother", "video games and learning", "a train journey across a country",
  "how a bridge was built", "a first job", "a desert adventure", "bees and why they matter", "a bakery that gives food away", "a record-breaking swimmer",
];
const READING_FORMATS = ["a story", "an interview", "a magazine article", "a blog post", "a news report", "a personal email"];

const LEVEL_SPECS: Record<CefrLevel, { words: string; paragraphs: string; questions: string; style: string }> = {
  A1: {
    words: "120–160 words",
    paragraphs: "3 paragraphs",
    questions: '6 questions: 3 "tfng" (at least one of each answer), 2 "mcq", 1 "gap"',
    style: "very short sentences, present simple and past simple, the most common 600 words",
  },
  A2: {
    words: "200–260 words",
    paragraphs: "4 paragraphs",
    questions: '8 questions: 4 "tfng" (at least one of each answer), 2 "mcq", 2 "gap"',
    style: "short sentences, common words, paraphrase the text in the questions",
  },
  B1: {
    words: "300–360 words",
    paragraphs: "4 or 5 paragraphs",
    questions: '8 questions: 4 "tfng" (at least one of each answer), 2 "mcq", 2 "gap"',
    style: "varied sentence length, some phrasal verbs and linkers, questions use synonyms rather than the text's words",
  },
  B2: {
    words: "380–450 words",
    paragraphs: "5 paragraphs",
    questions: '8 questions: 4 "tfng" (at least one of each answer), 3 "mcq" that test opinion or inference, 1 "gap"',
    style: "IELTS Academic Passage 1 style, richer vocabulary, the writer's opinion appears in places, questions paraphrase heavily",
  },
};

function pickThemes(count: number, from: readonly string[] = THEMES): string[] {
  return [...from].sort(() => Math.random() - 0.5).slice(0, count);
}

function topicLines(topics: readonly GrammarTopic[]): string {
  return topics.map((t) => `- ${t}: ${GRAMMAR_TOPICS[t].title} (${GRAMMAR_TOPICS[t].formula})`).join("\n");
}

function avoidLine(avoid: string[] | undefined): string {
  if (!avoid || avoid.length === 0) return "";
  return `\nDo NOT repeat or closely copy any of these existing items:\n${avoid.map((a) => `- ${a}`).join("\n")}`;
}

const looseList = z.object({ items: z.array(z.unknown()).min(1) });
const MAX_REPORTED_ISSUES = 4;

/**
 * Asks for a list and validates each item separately, so one bad item doesn't
 * throw away the whole batch. If nothing is valid, the model gets the concrete
 * validation problems and one more try.
 */
async function generateList<T>(schema: z.ZodType<T>, prompt: string, temperature: number): Promise<T[]> {
  const check = (items: unknown[]): { valid: T[]; issues: string[] } => {
    const valid: T[] = [];
    const issues: string[] = [];
    items.forEach((item, i) => {
      const parsed = schema.safeParse(item);
      if (parsed.success) valid.push(parsed.data);
      else issues.push(`item ${i}: ${parsed.error.issues.map((issue) => `${issue.path.join(".") || "item"} ${issue.message}`).join("; ")}`);
    });
    return { valid, issues };
  };

  const first = await generateStructured(looseList, BASE_SYSTEM, prompt, temperature);
  const firstCheck = check(first.items);
  if (firstCheck.valid.length > 0) return firstCheck.valid;

  console.warn("[generate] no valid items, retrying:", firstCheck.issues.slice(0, MAX_REPORTED_ISSUES));
  const second = await generateStructured(
    looseList,
    BASE_SYSTEM,
    [
      { role: "user", content: prompt },
      { role: "assistant", content: JSON.stringify(first) },
      {
        role: "user",
        content: `None of the items were valid:\n${firstCheck.issues.slice(0, MAX_REPORTED_ISSUES).join("\n")}\nFix every item and return {"items": [...]} again.`,
      },
    ],
    temperature,
  );
  const secondCheck = check(second.items);
  if (secondCheck.valid.length > 0) return secondCheck.valid;
  throw new LlmError("AI savollarni notoʻgʻri formatda yozdi. Qayta urin.", 502);
}

function chosenTopics(request: GenerateRequest): readonly GrammarTopic[] {
  if (request.topic) return [request.topic];
  if (request.weakTopics && request.weakTopics.length > 0) return request.weakTopics;
  return GRAMMAR_TOPIC_IDS;
}

async function generateGrammar(request: GenerateRequest) {
  const count = request.count ?? 10;
  const topics = chosenTopics(request);
  return generateList(
    generatedChoiceSchema,
    `Create ${count} multiple-choice grammar gap-fill questions.
Grammar topics (use these exact topic ids, spread the questions across them):
${topicLines(topics)}
Use everyday situations about: ${pickThemes(4).join(", ")}.
Each item: {"topic": topic id, "sentence": one sentence with exactly one "___" gap, "options": 4 different options, "answer": the correct option (copied exactly), "explainUz": why it is correct, in Uzbek}.
Only ONE option may be grammatically correct.${avoidLine(request.avoid)}
Return {"items": [...]}.`,
    0.9,
  );
}

async function generateErrors(request: GenerateRequest) {
  const count = request.count ?? 6;
  const topics = chosenTopics(request);
  return generateList(
    generatedErrorSchema,
    `Create ${count} "find the mistake" sentences. Each sentence has exactly ONE wrong word that must be REPLACED (never a missing or extra word).
Grammar topics (exact ids):
${topicLines(topics)}
Each item: {"topic": topic id, "words": the sentence split into words (punctuation stays attached to the word), "wrongIndex": index of the wrong word, "correction": ["the correct replacement", optional alternatives], "explainUz": short Uzbek explanation}.${avoidLine(request.avoid)}
Return {"items": [...]}.`,
    0.9,
  );
}

function generateReading(request: GenerateRequest) {
  const level = request.level ?? "A2";
  const spec = LEVEL_SPECS[level];
  const theme = pickThemes(1, READING_THEMES)[0];
  const format = pickThemes(1, READING_FORMATS)[0];
  return generateStructured(
    generatedPassageSchema,
    BASE_SYSTEM,
    `Write a CEFR ${level} reading passage (${spec.words}, ${spec.paragraphs}) — ${format} about "${theme}". Language: ${spec.style}.
Then write ${spec.questions}. tfng answers are TRUE / FALSE / NOT GIVEN; mcq has 4 options; gap answers are ONE word copied exactly from the passage and the question text ends with "(ONE WORD)".
JSON shape:
{"title": "...", "level": "${level}", "paragraphs": ["...", "..."], "glossary": [{"word": "difficult word from the text", "uz": "Uzbek meaning"}],
 "questions": [{"type": "tfng"|"mcq"|"gap", "text": "...", "options": ["a","b","c","d"] (mcq only), "answer": "...", "paragraph": 0-based index of the paragraph with the answer,
   "explainUz": "explains what the QUESTION means and which words/synonyms to look for — NOT the answer", "keywords": ["1-3 words from the passage near the answer"]}]}${avoidLine(request.avoid)}`,
    0.95,
  );
}

function quizTopicLabel(request: GenerateRequest): string {
  if (request.customTopic) return request.customTopic;
  if (request.topic) return `${GRAMMAR_TOPICS[request.topic].title} (${GRAMMAR_TOPICS[request.topic].formula})`;
  return "mixed Elementary grammar from Red and Blue Murphy";
}

async function generateQuiz(request: GenerateRequest) {
  const count = request.count ?? 8;
  const level = request.level ?? "A2";
  return generateList(
    quizItemSchema,
    `Create ${count} multiple-choice gap-fill questions that test this topic: "${quizTopicLabel(request)}".
If the topic names Murphy units, test the grammar those units of "English Grammar in Use" (Red = Essential, Blue = Intermediate) teach.
Level: CEFR ${level}. Use everyday situations about: ${pickThemes(4).join(", ")}. Every sentence must be new and different from the others.
Each item: {"sentence": one sentence with exactly one "___" gap, "options": 4 different options, "answer": the correct option (copied exactly), "explainUz": why it is correct, in Uzbek — name the rule}.
Only ONE option may be correct; distractors target typical mistakes of Uzbek learners.${avoidLine(request.avoid)}
Return {"items": [...]}.`,
    1,
  );
}

function generateListening(request: GenerateRequest) {
  const theme = pickThemes(1)[0];
  return generateStructured(
    generatedFormSchema,
    BASE_SYSTEM,
    `Write an IELTS Listening Part 1 style phone conversation (speaker A = staff, speaker B = customer) connected to "${theme}" (booking, registration, order, enquiry…).
It will be read aloud ONCE by text-to-speech, so:
- spell names letter by letter like "K. O. W. A. L. S. K. I." and say numbers in words ("oh seven seven one", "thirty-five pounds fifty"),
- include 2 distractors where the speaker corrects themselves ("forty… no, sorry, fourteen").
Then a form with 7 gaps covering: a spelled surname, a phone number, a price, a date or time, and other details.
JSON shape: {"title": "...", "instructionUz": "Uzbek instruction", "lines": [{"speaker": "A"|"B", "text": "..."}],
 "fields": [{"label": "Surname: ______" (must contain ______), "accept": ["correct answer in digits/normal spelling", "other acceptable forms"], "compact": true only for phone numbers/codes}]}${avoidLine(request.avoid)}`,
    0.9,
  );
}

function generateWriting(request: GenerateRequest) {
  return generateStructured(
    generatedWritingTaskSchema,
    BASE_SYSTEM,
    `Create one Elementary exam writing task about "${pickThemes(1)[0]}". kind is one of email, opinion, description, story.
JSON: {"kind": "...", "title": "short title", "prompt": "task instruction in English", "points": ["3-4 content points the learner must cover"]}${avoidLine(request.avoid)}`,
    1,
  );
}

const MODEL_ANSWER_WORDS: Record<CefrLevel, string> = { A1: "90–120", A2: "150–190", B1: "220–260", B2: "260–300" };

function generateModelAnswer(request: GenerateRequest) {
  const level = request.level ?? "A2";
  if (!request.task) throw new LlmError("Writing mavzusi yuborilmadi", 400);
  return generateStructured(
    modelAnswerSchema,
    BASE_SYSTEM,
    `Write a MODEL ANSWER the learner can study and imitate for this writing task:
"""${request.task}"""
Level: CEFR ${level}, ${MODEL_ANSWER_WORDS[level]} words in total. Write as an Uzbek teenager who studies and works (realistic, personal details are fine).
- "Advantages and disadvantages / do the advantages outweigh" essays: introduction (paraphrase + clear opinion), one paragraph of advantages, one of disadvantages, conclusion that answers the question.
- "Describe…" tasks: follow the teacher's sample structure (hook "If I had to choose…", what caught my attention, a highlight, feelings, "Looking back…").
- Use the teacher's linkers (although, despite, because, so, for instance…) correctly, but keep the vocabulary at ${level}.
JSON: {"title": "short title", "paragraphs": [{"roleUz": "paragraph role in Uzbek, e.g. Kirish, Afzalliklar, Xulosa", "text": "the English paragraph", "uz": "natural Uzbek translation of that paragraph"}],
"phrases": [{"en": "useful phrase used in the answer", "uz": "Uzbek meaning"}] (6-10 items), "tipUz": "one tip in Uzbek on how to write a similar answer alone"}`,
    0.7,
  );
}

function generateCueCard(request: GenerateRequest) {
  return generateStructured(
    generatedCueCardSchema,
    BASE_SYSTEM,
    `Create one IELTS Speaking Part 2 cue card suitable for A2 learners about "${pickThemes(1)[0]}".
JSON: {"topic": "Describe ...", "points": ["4 short prompts like 'where it is'"]}${avoidLine(request.avoid)}`,
    1,
  );
}

async function generateFresh(request: GenerateRequest): Promise<unknown> {
  switch (request.kind) {
    case "grammar":
      return { items: await generateGrammar(request) };
    case "errors":
      return { items: await generateErrors(request) };
    case "reading":
      return { item: await generateReading(request) };
    case "listening":
      return { item: await generateListening(request) };
    case "writing":
      return { item: await generateWriting(request) };
    case "cue-card":
      return { item: await generateCueCard(request) };
    case "quiz":
      return { items: await generateQuiz(request) };
    case "model-answer":
      return { item: await generateModelAnswer(request) };
  }
}

interface Banked {
  kind: BankKind;
  key: string;
  textOf: (item: unknown) => string;
}

function fieldOf(item: unknown, field: string): string {
  if (typeof item !== "object" || item === null) return "";
  const value: unknown = (item as Record<string, unknown>)[field];
  return typeof value === "string" ? value : "";
}

/** Which requests are mirrored to the disk bank, and under which key. */
function bankedFor(request: GenerateRequest): Banked | null {
  if (request.kind === "quiz") {
    return { kind: "quiz", key: `${bankKey(quizTopicLabel(request))}|${request.level ?? "A2"}`, textOf: (item) => fieldOf(item, "sentence") };
  }
  if (request.kind === "reading") return { kind: "reading", key: request.level ?? "A2", textOf: (item) => fieldOf(item, "title") };
  return null;
}

function itemsOf(result: unknown): unknown[] {
  if (typeof result !== "object" || result === null) return [];
  if ("items" in result && Array.isArray(result.items)) return result.items;
  if ("item" in result) return [result.item];
  return [];
}

/**
 * Generates fresh content and mirrors quiz/reading results to the disk bank.
 * When the AI fails (quota, network), unseen banked items are served instead.
 */
export async function generateContent(request: GenerateRequest): Promise<unknown> {
  const banked = bankedFor(request);
  try {
    const result = await generateFresh(request);
    if (banked) void saveToDiskBank(banked.kind, banked.key, itemsOf(result));
    return result;
  } catch (error) {
    if (!banked) throw error;
    const count = request.kind === "reading" ? 1 : (request.count ?? 8);
    const saved = await takeFromDiskBank(banked.kind, banked.key, count, banked.textOf, request.avoid ?? []);
    if (saved.length === 0) throw error;
    console.warn(`[generate] AI failed, served ${saved.length} item(s) from the disk bank`);
    return request.kind === "reading" ? { item: saved[0], fromBank: true } : { items: saved, fromBank: true };
  }
}
