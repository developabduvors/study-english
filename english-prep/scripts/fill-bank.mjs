// Fills the local question bank (.bank/*.json) while the free AI quota is available,
// so the endless quiz and reading keep working after the quota runs out.
//
// Usage (the app must be running: `npm run dev` in another terminal):
//   npm run bank:fill              -> 3 rounds
//   npm run bank:fill -- 6         -> 6 rounds
//   npm run bank:fill -- 5 reading -> 5 rounds, reading passages only (quiz = quiz only)
//   BANK_URL=http://localhost:3001 npm run bank:fill

const BASE_URL = process.env.BANK_URL ?? "http://localhost:3000";
const ROUNDS = Number(process.argv[2] ?? 3);
const ONLY = process.argv[3]; // "reading" | "quiz" | undefined (both)
const DELAY_MS = 8_000; // stays far below the app's 30 requests/minute limit
const MAX_FAILURES_IN_A_ROW = 3;

// Keep in sync with TEACHER_TOPICS in src/components/grammar/EndlessQuiz.tsx.
const QUIZ_TOPICS = [
  "Blue Murphy 112–119: although, in case, unless, as, like, for/during/while, by/until",
  "Conditionals: zero, first, second, third, mixed",
  "Modal verbs: can, could, must, have to, should",
  "Present perfect vs past simple",
  "Quantifiers: some, any, much, many, a few, a little",
  "Comparatives, superlatives and as … as",
  "Prepositions of time and place: in, on, at",
  "Relative clauses: who, which, where, whose",
];
const QUIZ_LEVEL = "A2";
const READING_LEVELS = ["A1", "A2", "B1", "B2"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(body) {
  const response = await fetch(`${BASE_URL}/api/ai/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `HTTP ${response.status}`);
  if (data?.fromBank) throw new Error("AI limiti tugagan (javob bankdan keldi)");
  return data;
}

async function main() {
  try {
    await fetch(`${BASE_URL}/api/ai/status`);
  } catch {
    console.error(`Ilova ishlamayapti: ${BASE_URL}. Avval boshqa terminalda "npm run dev" ni ishga tushir.`);
    process.exit(1);
  }

  const jobs = [];
  for (let round = 0; round < ROUNDS; round += 1) {
    if (ONLY !== "reading") for (const topic of QUIZ_TOPICS) jobs.push({ label: `quiz: ${topic.split(":")[0]}`, body: { kind: "quiz", customTopic: topic, level: QUIZ_LEVEL, count: 10 } });
    if (ONLY !== "quiz") for (const level of READING_LEVELS) jobs.push({ label: `reading ${level}`, body: { kind: "reading", level } });
  }

  let saved = 0;
  let failures = 0;
  for (const [i, job] of jobs.entries()) {
    try {
      const data = await request(job.body);
      const count = Array.isArray(data.items) ? data.items.length : 1;
      saved += count;
      failures = 0;
      console.log(`[${i + 1}/${jobs.length}] ${job.label}: +${count}`);
    } catch (error) {
      failures += 1;
      console.warn(`[${i + 1}/${jobs.length}] ${job.label}: ${error.message}`);
      if (failures >= MAX_FAILURES_IN_A_ROW) {
        console.warn("Ketma-ket xatolar — AI limiti tugagan boʻlishi mumkin. Toʻxtatildi, keyinroq qayta ishga tushir.");
        break;
      }
    }
    await sleep(DELAY_MS);
  }
  console.log(`Tayyor: bankka ${saved} ta yangi element qoʻshildi (.bank papkasi).`);
}

await main();
