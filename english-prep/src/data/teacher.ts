import type { Structure, WritingTask } from "./writing";

/**
 * The teacher's own templates ("shablon") from the class materials
 * (speaking.patterns, linkers, too/enough, sample Part 2 essay).
 */
export const TEACHER_STRUCTURES: Structure[] = [
  { id: "t-reason", pattern: "The reason why is that ___.", meaningUz: "Sababi shundaki … (ustoz shabloni)", example: "The reason why is that it helps me relax after school." },
  { id: "t-instance", pattern: "For instance, ___.", meaningUz: "Masalan, … (ustoz shabloni)", example: "For instance, last weekend I played football with my cousins for three hours." },
  { id: "t-into", pattern: "So yeah, I am into ___.", meaningUz: "Xullas, men … ni yoqtiraman", example: "So yeah, I am into playing online games." },
  { id: "t-not-into", pattern: "So yeah, I am not into ___.", meaningUz: "Xullas, men … ni yoqtirmayman", example: "So yeah, I am not into eating fast food." },
  {
    id: "t-kind",
    pattern: "I am a kind of person who likes different types of ___, but if I have to choose only one of them, that would probably be ___.",
    meaningUz: "“Favourite” savollar uchun boshlanish (ustoz shabloni)",
    example: "I am a kind of person who likes different types of music, but if I have to choose only one of them, that would probably be pop.",
  },
  { id: "t-fond", pattern: "So yeah, I am fond of ___.", meaningUz: "Xullas, men … ni juda yaxshi koʻraman", example: "So yeah, I am fond of listening to pop music." },
  { id: "t-even-though", pattern: "Even though ___, ___.", meaningUz: "…ga qaramasdan, … (ikkalasi ham S+V)", example: "Even though it rained heavily yesterday, we went outside." },
  { id: "t-despite", pattern: "Despite ___, ___.", meaningUz: "…ga qaramasdan (keyin OT yoki V-ing)", example: "Despite the bad weather, we enjoyed our picnic." },
  { id: "t-in-case", pattern: "___ in case ___.", meaningUz: "… boʻlib qolishi mumkinligi uchun (oldindan)", example: "I always take an umbrella in case it rains." },
  { id: "t-too", pattern: "___ too ___ to ___.", meaningUz: "… uchun juda (ortiqcha) …", example: "My little brother is too young to drive a car." },
  { id: "t-enough", pattern: "___ enough to ___.", meaningUz: "… uchun yetarlicha …", example: "My sister is old enough to travel alone." },
  { id: "t-if-choose", pattern: "If I had to choose one ___, I'd go for ___.", meaningUz: "Agar bittasini tanlashim kerak boʻlsa, … ni tanlardim (Part 2 boshlanishi)", example: "If I had to choose one city, I'd go for Samarkand." },
  { id: "t-caught", pattern: "What caught my attention straight away was ___.", meaningUz: "Darhol eʼtiborimni tortgan narsa … edi", example: "What caught my attention straight away was the beautiful blue domes." },
  { id: "t-highlight", pattern: "One of the highlights of ___ was ___.", meaningUz: "…ning eng yorqin lahzalaridan biri … edi", example: "One of the highlights of the trip was trying plov in the old city." },
  { id: "t-looking-back", pattern: "Looking back, ___.", meaningUz: "Ortga qarab, … (xulosa)", example: "Looking back, it was one of the best days of my life." },
];

/** Context given to the AI so its feedback follows the teacher's method. */
export const TEACHER_CONTEXT = `The learner's teacher (an Uzbek language centre, books: Red Murphy → Blue Murphy, Essential Words, Reading Challenge, Listening Tactics) requires this SPEAKING TEMPLATE:
- "Do you like…?" → "Yes, I do / No, I don't. The reason why is that + S+V. For example / For instance, + S+V. So yeah, I am into … / I am not into …"
- "What is your favourite…?" → "I am a kind of person who likes different types of …, but if I have to choose only one of them, that would probably be … The reason why is that … For instance … So yeah, I am fond of + noun / V-ing."
Part 2 / writing "Describe…" answers follow the teacher's sample: hook ("If I had to choose one…, I'd go for…"), what caught my attention, a highlight, feelings, "Looking back…" conclusion.
Linkers taught: and, but, so, because, or, although / even though (+S+V), despite / in spite of (+noun/V-ing), in case, too … to, … enough to.
IELTS WRITING TASK 2 method ("IELTS Warrior" slides):
- Body paragraphs follow the TIEER ladder, one sentence per step: T = general topic sentence with no specific idea yet ("There are several advantages of …"), I = one specific idea ("The main advantage is that …"), E = explanation of how and why ("This means that …", "The reason for this is …"), Ex = a realistic, specific example, no personal stories or invented statistics ("For instance, a [person] who [situation] can [action]"), R = result / final impact ("As a result, …", "Consequently, …").
- Paraphrasing the question: identical meaning, at least 2 techniques (synonyms, word forms, active → passive, new structure), natural collocations, never 4 or more words in a row copied from the question.
- "Discuss both views" essay: intro = paraphrase + "In this essay, I will discuss both views and give my own opinion."; body 1 (about 4 sentences) = the view the writer agrees with less: "On the one hand, some people believe that …" + reason + example + result; body 2 (7 sentences) = "On the other hand, others, including myself, believe the latter view is more beneficial for several reasons." + "The primary reason is that …" + explanation + example + "One more crucial factor is that …" + "It means that …" + result; conclusion = "In conclusion, although …, I believe … is more beneficial." with no new ideas.`;

export type TemplateKind = "like" | "favourite";

export interface TemplateStep {
  label: string;
  starter: string;
  /** Any of these phrases proves the step is present. */
  patterns: RegExp[];
}

export const SPEAKING_TEMPLATES: Record<TemplateKind, { title: string; steps: TemplateStep[]; model: string }> = {
  like: {
    title: "“Do you like…?” savollari",
    steps: [
      { label: "Javob", starter: "Yes, I do. / No, I don't.", patterns: [/\b(yes|no)\b/i, /\bi (do|don't|do not)\b/i] },
      { label: "Sabab", starter: "The reason why is that …", patterns: [/the reason (why )?is that/i, /\bbecause\b/i] },
      { label: "Misol", starter: "For instance / For example, …", patterns: [/for (instance|example)/i] },
      { label: "Xulosa", starter: "So yeah, I am (not) into …", patterns: [/so yeah/i, /i'?m (not )?into|i am (not )?into/i] },
    ],
    model:
      "Yes, I do. The reason why is that it is delicious and refreshing. For instance, I ate two bars of dark chocolate yesterday and it was fantastic. So yeah, I am into eating chocolate.",
  },
  favourite: {
    title: "“What is your favourite…?” savollari",
    steps: [
      { label: "Boshlanish", starter: "I am a kind of person who likes different types of …, but if I have to choose only one of them, that would probably be …", patterns: [/kind of person who likes/i, /if i (have|had) to choose/i] },
      { label: "Sabab", starter: "The reason why is that …", patterns: [/the reason (why )?is that/i, /\bbecause\b/i] },
      { label: "Misol", starter: "For instance, …", patterns: [/for (instance|example)/i] },
      { label: "Xulosa", starter: "So yeah, I am fond of …", patterns: [/so yeah/i, /fond of/i] },
    ],
    model:
      "I am a kind of person who likes different types of sports, but if I have to choose only one of them, that would probably be football. The reason why is that it is very interesting and it helps me keep fit. For instance, I always play football with my friends once a week and it is quite amazing. So yeah, I am fond of playing football.",
  },
};

export interface TemplateQuestion {
  kind: TemplateKind;
  question: string;
}

const LIKE_TOPICS = [
  "chocolate", "online games", "reading books", "cooking", "watching films", "shopping", "travelling", "rainy days", "your hometown",
  "sport", "listening to music", "drawing", "taking photos", "spicy food", "getting up early", "studying English", "animals", "social media",
];

const FAVOURITE_TOPICS = [
  "drink", "social media platform", "restaurant", "place to visit", "subject at school", "movie or TV show", "type of music",
  "type of sports", "season", "food", "holiday", "colour", "book", "game", "city in Uzbekistan", "day of the week",
];

export const TEMPLATE_QUESTIONS: TemplateQuestion[] = [
  ...LIKE_TOPICS.map((t) => ({ kind: "like" as const, question: `Do you like ${t}?` })),
  ...FAVOURITE_TOPICS.map((t) => ({ kind: "favourite" as const, question: `What is your favourite ${t}?` })),
];

/** "Describe…" tasks the teacher gave for writing homework. */
export const TEACHER_WRITING_TASKS: WritingTask[] = [
  {
    id: "t-w-food",
    kind: "description",
    title: "⭐ Ustoz: favourite traditional food",
    prompt: "Describe your favourite traditional food.",
    points: ["what it is and where it comes from", "how it is made", "when you usually eat it", "why you like it"],
    minWords: 100, maxWords: 150, minutes: 20, minParagraphs: 4,
  },
  {
    id: "t-w-lost",
    kind: "story",
    title: "⭐ Ustoz: a time you got lost",
    prompt: "Describe a time when you got lost while going somewhere.",
    points: ["where you were going", "how you got lost", "what you did", "how you felt"],
    minWords: 100, maxWords: 150, minutes: 20, minParagraphs: 4,
  },
  {
    id: "t-w-picnic",
    kind: "story",
    title: "⭐ Ustoz: a picnic in the forest",
    prompt: "Describe a time when you had a picnic in the forest.",
    points: ["when and where it was", "who you were with", "what you did", "why it was memorable"],
    minWords: 100, maxWords: 150, minutes: 20, minParagraphs: 4,
  },
  {
    id: "t-w-event",
    kind: "story",
    title: "⭐ Ustoz: organising a happy event",
    prompt: "Describe a time when you organised a happy event successfully.",
    points: ["what the event was", "how you organised it", "who came", "why it was successful"],
    minWords: 100, maxWords: 150, minutes: 20, minParagraphs: 4,
  },
  {
    id: "t-w-city",
    kind: "description",
    title: "⭐ Ustoz: a city you visited and enjoyed",
    prompt: "Describe a city which you visited and enjoyed.",
    points: ["which city and when you went", "what caught your attention", "a highlight of the visit", "looking back — how you feel about it"],
    minWords: 100, maxWords: 150, minutes: 20, minParagraphs: 4,
  },
];
