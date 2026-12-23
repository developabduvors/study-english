import { z } from "zod";
import { GRAMMAR_TOPIC_IDS } from "@/data/grammar";

const shortText = z.string().trim().min(1).max(300);
const TFNG = ["TRUE", "FALSE", "NOT GIVEN"] as const;

export const grammarTopicSchema = z.enum(GRAMMAR_TOPIC_IDS);

// ---------- Generated content (shapes match src/data/* types) ----------

export const generatedChoiceSchema = z
  .object({
    topic: grammarTopicSchema,
    sentence: z.string().trim().min(8).max(200),
    options: z.array(z.string().trim().min(1).max(40)).length(4),
    answer: z.string().trim().min(1).max(40),
    explainUz: shortText,
  })
  .refine((item) => item.sentence.split("___").length === 2, "sentence must contain exactly one ___")
  .refine((item) => item.options.includes(item.answer), "answer must be one of the options")
  .refine((item) => new Set(item.options.map((o) => o.toLowerCase())).size === 4, "options must be different");

export const generatedErrorSchema = z
  .object({
    topic: grammarTopicSchema,
    words: z.array(z.string().trim().min(1).max(30)).min(3).max(14),
    wrongIndex: z.number().int().min(0),
    correction: z.array(z.string().trim().min(1).max(30)).min(1).max(3),
    explainUz: shortText,
  })
  .refine((item) => item.wrongIndex < item.words.length, "wrongIndex out of range")
  .refine(
    (item) => !item.correction.some((c) => c.toLowerCase() === item.words[item.wrongIndex]?.toLowerCase()),
    "correction must differ from the wrong word",
  );

const readingQuestionSchema = z.object({
  type: z.enum(["tfng", "mcq", "gap"]),
  text: z.string().trim().min(5).max(250),
  options: z.array(z.string().trim().min(1).max(120)).length(4).optional(),
  answer: z.string().trim().min(1).max(120),
  paragraph: z.number().int().min(0),
  explainUz: shortText,
  keywords: z.array(z.string().trim().min(1).max(40)).min(1).max(3),
});

export const generatedPassageSchema = z
  .object({
    title: z.string().trim().min(3).max(80),
    level: z.string().trim().min(1).max(10),
    paragraphs: z.array(z.string().trim().min(80).max(900)).min(3).max(5),
    glossary: z.array(z.object({ word: z.string().trim().min(1).max(40), uz: z.string().trim().min(1).max(80) })).min(3).max(8),
    questions: z.array(readingQuestionSchema).min(6).max(8),
  })
  .superRefine((passage, ctx) => {
    const fullText = passage.paragraphs.join(" ").toLowerCase();
    passage.questions.forEach((q, i) => {
      if (q.paragraph >= passage.paragraphs.length) ctx.addIssue({ code: "custom", path: ["questions", i, "paragraph"], message: "paragraph out of range" });
      if (q.type === "tfng" && !TFNG.includes(q.answer as (typeof TFNG)[number])) {
        ctx.addIssue({ code: "custom", path: ["questions", i, "answer"], message: "tfng answer must be TRUE, FALSE or NOT GIVEN" });
      }
      if (q.type === "mcq" && !q.options?.includes(q.answer)) {
        ctx.addIssue({ code: "custom", path: ["questions", i, "answer"], message: "mcq answer must be one of options" });
      }
      if (q.type === "gap" && !fullText.includes(q.answer.toLowerCase())) {
        ctx.addIssue({ code: "custom", path: ["questions", i, "answer"], message: "gap answer must be copied from the passage" });
      }
    });
  });

export const generatedFormSchema = z.object({
  title: z.string().trim().min(3).max(80),
  instructionUz: shortText,
  lines: z
    .array(z.object({ speaker: z.enum(["A", "B"]), text: z.string().trim().min(2).max(300) }))
    .min(10)
    .max(22),
  fields: z
    .array(
      z.object({
        label: z.string().trim().min(5).max(80).refine((l) => l.includes("______"), "label must contain ______"),
        accept: z.array(z.string().trim().min(1).max(40)).min(1).max(5),
        compact: z.boolean().optional(),
      }),
    )
    .min(5)
    .max(8),
});

export const generatedWritingTaskSchema = z.object({
  kind: z.enum(["email", "opinion", "description", "story"]),
  title: z.string().trim().min(3).max(80),
  prompt: z.string().trim().min(10).max(300),
  points: z.array(z.string().trim().min(2).max(100)).min(3).max(4),
});

export const generatedCueCardSchema = z.object({
  topic: z.string().trim().min(10).max(120),
  points: z.array(z.string().trim().min(2).max(80)).length(4),
});

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];
export const cefrLevelSchema = z.enum(CEFR_LEVELS);

/** Endless-quiz question: like a grammar choice item, but the topic is free text the learner typed. */
export const quizItemSchema = z
  .object({
    sentence: z.string().trim().min(8).max(220),
    options: z.array(z.string().trim().min(1).max(40)).length(4),
    answer: z.string().trim().min(1).max(40),
    explainUz: shortText,
  })
  .refine((item) => item.sentence.split("___").length === 2, "sentence must contain exactly one ___")
  .refine((item) => item.options.includes(item.answer), "answer must be one of the options")
  .refine((item) => new Set(item.options.map((o) => o.toLowerCase())).size === 4, "options must be different");

export type QuizItem = z.infer<typeof quizItemSchema>;

export const modelAnswerSchema = z.object({
  title: z.string().trim().min(3).max(120),
  paragraphs: z
    .array(
      z.object({
        roleUz: z.string().trim().min(2).max(60),
        text: z.string().trim().min(30).max(1200),
        uz: z.string().trim().min(10).max(1500),
      }),
    )
    .min(3)
    .max(6),
  phrases: z.array(z.object({ en: z.string().trim().min(2).max(80), uz: z.string().trim().min(2).max(120) })).min(3).max(12),
  tipUz: shortText,
});

export type ModelAnswer = z.infer<typeof modelAnswerSchema>;

export const generateRequestSchema = z.object({
  kind: z.enum(["grammar", "errors", "reading", "listening", "writing", "cue-card", "quiz", "model-answer"]),
  /** Writing task the AI should answer (model-answer only). */
  task: z.string().trim().min(10).max(600).optional(),
  topic: grammarTopicSchema.optional(),
  /** Any topic the learner typed, e.g. "Blue Murphy 112–119" (quiz only). */
  customTopic: z.string().trim().min(2).max(120).optional(),
  level: cefrLevelSchema.optional(),
  weakTopics: z.array(grammarTopicSchema).max(18).optional(),
  count: z.number().int().min(1).max(15).optional(),
  avoid: z.array(z.string().max(200)).max(40).optional(),
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;

// ---------- Feedback ----------

const feedbackErrorSchema = z.object({
  quote: z.string().trim().min(1).max(200),
  category: z.enum(["grammar", "spelling", "punctuation", "vocabulary", "structure"]),
  hintUz: shortText,
  correction: z.string().trim().min(1).max(250),
});

export const writingFeedbackSchema = z.object({
  score: z.number().min(0).max(10),
  summaryUz: z.string().trim().min(1).max(600),
  strengthsUz: z.array(shortText).max(4),
  errors: z.array(feedbackErrorSchema).max(12),
  taskUz: shortText,
  nextStepUz: shortText,
});

export const speakingFeedbackSchema = z.object({
  score: z.number().min(0).max(10),
  summaryUz: z.string().trim().min(1).max(600),
  errors: z.array(feedbackErrorSchema).max(10),
  betterVersion: z.string().trim().min(1).max(1500),
  tipUz: shortText,
});

export const recitationFeedbackSchema = z.object({
  coverage: z.number().min(0).max(100),
  summaryUz: z.string().trim().min(1).max(600),
  missed: z.array(z.object({ original: z.string().trim().min(1).max(300), hintUz: shortText })).max(8),
  changed: z.array(z.object({ said: z.string().trim().min(1).max(200), original: z.string().trim().min(1).max(200), okUz: shortText })).max(8),
  errors: z.array(feedbackErrorSchema).max(6),
  tipUz: shortText,
});

export type RecitationFeedback = z.infer<typeof recitationFeedbackSchema>;

export const feedbackRequestSchema = z.object({
  kind: z.enum(["writing", "speaking", "translation", "recitation"]),
  task: z.string().trim().min(3).max(600),
  text: z.string().trim().min(3).max(6000),
  /** Original text the learner tried to retell from memory (recitation only). */
  reference: z.string().trim().min(20).max(6000).optional(),
  structures: z.array(z.string().max(200)).max(40).optional(),
});

export const translationCheckSchema = z.object({
  correct: z.boolean(),
  hintUz: shortText,
  correction: z.string().trim().min(1).max(300),
});

export type WritingFeedback = z.infer<typeof writingFeedbackSchema>;
export type TranslationCheck = z.infer<typeof translationCheckSchema>;
export type SpeakingFeedback = z.infer<typeof speakingFeedbackSchema>;

// ---------- Tutor agent ----------

export const tutorReplySchema = z.object({
  reply: z.string().trim().min(1).max(4000),
  memory: z.string().trim().max(300).nullable().optional(),
});

export const tutorRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) }))
    .min(1)
    .max(30),
  snapshot: z.string().max(4000),
  memories: z.array(z.string().max(300)).max(50),
});

export type TutorReply = z.infer<typeof tutorReplySchema>;

// ---------- Memory sync (Obsidian) ----------

const statSchema = z.object({ correct: z.number().int().min(0), total: z.number().int().min(0) });

export const memorySyncSchema = z.object({
  examDate: z.string().max(20),
  skills: z.record(z.string().max(20), statSchema),
  topics: z.record(z.string().max(40), statSchema),
  days: z.array(z.string().max(20)).max(400),
  mistakes: z
    .array(
      z.object({
        skill: z.string().max(20),
        topic: z.string().max(40),
        prompt: z.string().max(400),
        correct: z.string().max(400),
        yourAnswer: z.string().max(400),
      }),
    )
    .max(300),
  mocks: z
    .array(z.object({ date: z.string().max(20), listening: z.number(), reading: z.number(), grammar: z.number(), total: z.number() }))
    .max(100),
  /** Seconds studied today per section, and the daily goals in minutes. */
  studyToday: z.record(z.string().max(20), z.number().min(0).max(86_400)).optional(),
  goals: z.record(z.string().max(20), z.number().min(0).max(600)).optional(),
});

export const writingNoteSchema = z.object({
  title: z.string().trim().min(1).max(120),
  prompt: z.string().max(600),
  text: z.string().min(1).max(6000),
  feedback: z.string().max(6000).optional(),
});

export type MemorySync = z.infer<typeof memorySyncSchema>;

// ---------- Agent lessons ----------

export const lessonSchema = z.object({
  title: z.string().trim().min(3).max(120),
  storyUz: z.string().trim().min(20).max(1200),
  ruleUz: z.string().trim().min(10).max(1200),
  formula: z.string().trim().min(3).max(200),
  examples: z
    .array(z.object({ en: z.string().trim().min(3).max(200), uz: z.string().trim().min(2).max(250), noteUz: z.string().trim().max(250) }))
    .min(4)
    .max(7),
  memoryTrickUz: z.string().trim().min(10).max(600),
  mistakes: z
    .array(z.object({ wrong: z.string().trim().min(2).max(200), right: z.string().trim().min(2).max(200), whyUz: z.string().trim().min(3).max(300) }))
    .min(2)
    .max(5),
  practice: z.array(z.unknown()).min(4).max(8),
  summaryUz: z.string().trim().min(10).max(600),
});

export const lessonRequestSchema = z.object({
  topic: grammarTopicSchema,
  foundation: z.boolean(),
  mistakes: z.array(z.string().max(300)).max(10),
});

export type Lesson = Omit<z.infer<typeof lessonSchema>, "practice"> & { practice: z.infer<typeof generatedChoiceSchema>[] };

// ---------- Listening help (agent explains a missed answer) ----------

export const listeningHelpRequestSchema = z.object({
  lines: z
    .array(z.object({ speaker: z.enum(["A", "B"]).optional(), text: z.string().max(400) }))
    .min(1)
    .max(30),
  question: z.string().trim().min(1).max(200),
  correct: z.string().trim().min(1).max(100),
  answer: z.string().max(100),
});

export const listeningHelpSchema = z.object({
  lineIndexes: z.array(z.number().int().min(0)).min(1).max(3),
  hintUz: z.string().trim().min(5).max(400),
  explanationUz: z.string().trim().min(5).max(700),
});

export type ListeningHelp = z.infer<typeof listeningHelpSchema>;

// ---------- Pronunciation ----------

const englishWord = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[A-Za-z][A-Za-z' -]*$/, "only English letters");

/** ~1 MB of base64 ≈ 30 s of 16 kHz mono WAV — far more than one word needs. */
export const MAX_AUDIO_BASE64 = 1_000_000;

export const pronunciationRequestSchema = z.object({
  word: englishWord,
  audio: z.string().min(100).max(MAX_AUDIO_BASE64).regex(/^[A-Za-z0-9+/=]+$/, "base64"),
  /** What the browser's own speech recognition heard (best first). */
  browserHeard: z.array(z.string().max(80)).max(5),
});

export const pronunciationTipsSchema = z.object({
  problemUz: z.string().trim().max(400),
  tipUz: z.string().trim().max(400),
});

const earSchema = z.object({ ear: z.enum(["browser", "whisper", "gemini"]), heard: z.string().max(80), ok: z.boolean() });

export const pronunciationResultSchema = z.object({
  heard: z.string().max(80),
  verdict: z.enum(["correct", "wrong", "unsure"]),
  score: z.number().min(0).max(10),
  ears: z.array(earSchema).max(3),
  problemUz: z.string().max(400),
  tipUz: z.string().max(400),
});

export const wordInfoRequestSchema = z.object({ word: englishWord });

export const wordInfoSchema = z.object({
  ipa: z.string().trim().min(1).max(60),
  uzReading: z.string().trim().min(1).max(60),
  stressUz: z.string().trim().max(200),
  tipUz: z.string().trim().max(300),
});

export type PronunciationResult = z.infer<typeof pronunciationResultSchema>;
export type WordInfo = z.infer<typeof wordInfoSchema>;

// ---------- Grammar: detailed explanation of one quiz question ----------

export const grammarExplainRequestSchema = z.object({
  sentence: z.string().trim().min(3).max(400),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(6),
  answer: z.string().trim().min(1).max(120),
  /** The learner's wrong pick; omitted when they answered correctly. */
  picked: z.string().trim().min(1).max(120).optional(),
  /** Short explanation already shipped with the question. */
  hintUz: z.string().trim().max(400).optional(),
  /** Topic or Murphy unit title, e.g. "Present continuous". */
  topic: z.string().trim().max(120).optional(),
});

export type GrammarExplainRequest = z.infer<typeof grammarExplainRequestSchema>;

export const grammarExplanationSchema = z.object({
  ruleUz: z.string().trim().min(1).max(600),
  formula: z.string().trim().min(1).max(200),
  whyCorrectUz: shortText,
  whyWrongUz: z.string().trim().max(300),
  examples: z
    .array(z.object({ en: z.string().trim().min(1).max(200), uz: z.string().trim().min(1).max(200) }))
    .min(2)
    .max(4),
  mistakeUz: shortText,
  tipUz: shortText,
});

export type GrammarExplanation = z.infer<typeof grammarExplanationSchema>;
