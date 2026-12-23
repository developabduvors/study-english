"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import { Ear, Layers, Mic, PenLine, RotateCcw, Volume2 } from "lucide-react";
import { TEACHER_VOCAB, type VocabWord } from "@/data/teacher-content";
import { addMistake, recordAnswer } from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { useStored } from "@/lib/storage";
import {
  DEFAULT_REMINDER,
  EMPTY_LEARNED,
  EMPTY_LEARNING,
  LEARNED_KEY,
  LEARNING_KEY,
  MASTER_STREAK,
  REMINDER_KEY,
  markUnknown,
  type LearningWord,
  type ReminderSettings,
} from "@/lib/vocab-srs";
import { isAnswerCorrect, shuffle } from "@/lib/text";
import { WordPronounce } from "../pronunciation/WordPronounce";
import { VoicePicker } from "../VoicePicker";
import { Feedback, GameSummary, SpellingDiff } from "../ui";

type Mode = "cards" | "type" | "dictation" | "speak";

const ROUND_SIZE = 20;
const MAX_TRIES = 2;

const MODES: { id: Mode; label: string; icon: typeof Layers; text: string }[] = [
  { id: "cards", label: "Kartochkalar", icon: Layers, text: "Soʻzni koʻr, maʼnosini esla, keyin kartani aylantir. “Bilmadim” desang — soʻz oxirida yana chiqadi." },
  { id: "type", label: "Yozib koʻr", icon: PenLine, text: "Oʻzbekcha maʼno beriladi — inglizcha soʻzni toʻgʻri imlo bilan yoz. Xato boʻlsa, avval maslahat beriladi." },
  { id: "dictation", label: "Eshit va yoz", icon: Ear, text: "Soʻz faqat bir marta aytiladi — eshitib, toʻgʻri yoz. Listeningʼdagi imlo xatolarini shu yoʻqotadi." },
  { id: "speak", label: "Talaffuz", icon: Mic, text: "Soʻzni eshit, qanday oʻqilishini koʻr, keyin oʻzing ayt — agent (3 ta “quloq”) toʻgʻri yoki xato talaffuz qilganingni aytadi." },
];

function sayWord(word: string): void {
  speakLines([{ text: word }], { rate: 0.85 });
}

/** All units together, without duplicates (e.g. "ill" appears in two units). */
const ALL_WORDS: VocabWord[] = [...new Map(TEACHER_VOCAB.flatMap((u) => u.words).map((w) => [w.en.toLowerCase(), w])).values()];

/** Words sharing the same Uzbek meaning (e.g. probably / perhaps) are all accepted. */
const ACCEPTED_BY_UZ = new Map<string, string[]>();
TEACHER_VOCAB.flatMap((u) => u.words).forEach((w) => ACCEPTED_BY_UZ.set(w.uz, [...(ACCEPTED_BY_UZ.get(w.uz) ?? []), w.en]));

function acceptedFor(word: VocabWord, mode: "type" | "dictation"): string[] {
  // In dictation the learner hears one exact word, so only that spelling counts.
  return mode === "dictation" ? [word.en] : (ACCEPTED_BY_UZ.get(word.uz) ?? [word.en]);
}

/** First letter plus dots: a hint that doesn't give the whole word away. */
function letterHint(word: string): string {
  return word
    .split("")
    .map((ch, i) => (i === 0 || ch === " " || ch === "-" ? ch : "•"))
    .join("");
}

function Flashcards({ words, onFinish }: { words: VocabWord[]; onFinish: (known: number) => void }): ReactNode {
  const [queue, setQueue] = useState(words);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const word = queue[0];

  if (!word) return null;

  function answer(isKnown: boolean): void {
    const firstTime = !seen.has(word.en);
    const knownNow = known + (firstTime && isKnown ? 1 : 0);
    if (!isKnown) markUnknown(word);
    if (firstTime) {
      recordAnswer("vocabulary", "flashcards", isKnown);
      setKnown(knownNow);
      setSeen((s) => new Set(s).add(word.en));
    }
    setFlipped(false);
    // Unknown words go back to the end of the queue until the learner knows them.
    const nextQueue = isKnown ? queue.slice(1) : [...queue.slice(1), queue[0]];
    setQueue(nextQueue);
    if (nextQueue.length === 0) onFinish(knownNow);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-base-content/60">Qoldi: {queue.length}</p>
      <button
        type="button"
        onClick={() => {
          setFlipped((f) => !f);
          if (!flipped) sayWord(word.en);
        }}
        className={`grid h-56 w-full max-w-md place-items-center rounded-box border-2 p-6 text-center transition-all ${flipped ? "border-lime-500 bg-lime-500/10" : "border-base-300 bg-base-200 hover:border-lime-500/60"}`}
      >
        {flipped ? (
          <span>
            <span className="block text-3xl font-extrabold">{word.en}</span>
            <span className="mt-2 block text-xl text-base-content/70">{word.uz}</span>
          </span>
        ) : (
          <span>
            <span className="block text-3xl font-extrabold">{word.en}</span>
            <span className="mt-2 block text-sm text-base-content/50">Maʼnosini esla, keyin bos</span>
          </span>
        )}
      </button>
      {flipped ? (
        <div className="flex gap-2">
          <button type="button" className="btn btn-error btn-outline" onClick={() => answer(false)}>
            Bilmadim
          </button>
          <button type="button" className="btn btn-success" onClick={() => answer(true)}>
            Bilardim ✓
          </button>
        </div>
      ) : null}
    </div>
  );
}

function TypingGame({ words, mode, onFinish }: { words: VocabWord[]; mode: "type" | "dictation"; onFinish: (correct: number) => void }): ReactNode {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<"asking" | "correct" | "revealed">("asking");
  const [lastWrong, setLastWrong] = useState("");
  const [correct, setCorrect] = useState(0);
  const [played, setPlayed] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [altPlayed, setAltPlayed] = useState(false);
  const word = words[index];

  if (!word) return null;

  function play(): void {
    if (played) return;
    setPlayed(true);
    sayWord(word.en);
  }

  /** First miss on a word: it goes to the reminder list and the mistake notebook once. */
  function registerMiss(answer: string): void {
    if (tries > 0 || hintShown) return;
    markUnknown(word);
    addMistake({
      id: `voc-${mode}-${word.en}`,
      skill: "vocabulary",
      topic: mode,
      prompt: mode === "dictation" ? "Eshit va yoz (soʻz)" : `Inglizchasini yoz: ${word.uz}`,
      correct: word.en,
      yourAnswer: answer || "(bilmadim)",
      noteUz: `${word.en} — ${word.uz}`,
      speak: mode === "dictation" ? word.en : undefined,
    });
  }

  function showHint(): void {
    registerMiss("(maslahat oldi)");
    setHintShown(true);
  }

  function giveUp(): void {
    registerMiss("");
    recordAnswer("vocabulary", mode, false);
    setState("revealed");
    sayWord(word.en);
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (state !== "asking" || !input.trim()) return;
    if (isAnswerCorrect(input, acceptedFor(word, mode))) {
      // Only an unaided first answer counts as "known".
      const clean = tries === 0 && !hintShown;
      if (clean) setCorrect((c) => c + 1);
      recordAnswer("vocabulary", mode, clean);
      setState("correct");
      return;
    }
    registerMiss(input);
    setLastWrong(input);
    const nextTries = tries + 1;
    setTries(nextTries);
    setHintShown(true);
    setInput("");
    if (nextTries >= MAX_TRIES) {
      recordAnswer("vocabulary", mode, false);
      setState("revealed");
      sayWord(word.en);
    }
  }

  function next(): void {
    if (index + 1 >= words.length) {
      onFinish(correct);
      return;
    }
    setIndex((i) => i + 1);
    setInput("");
    setTries(0);
    setState("asking");
    setLastWrong("");
    setPlayed(false);
    setHintShown(false);
    setAltPlayed(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
      <p className="text-center text-sm text-base-content/60">
        {index + 1} / {words.length} · ✔ {correct}
      </p>
      <div className="rounded-box bg-lime-500/10 p-6 text-center">
        {mode === "type" ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-wider text-base-content/60">Oʻzbekcha</p>
            <p className="text-3xl font-bold">{word.uz}</p>
            <p className="mt-1 text-sm text-base-content/60">↓ Inglizchasini yoz</p>
          </>
        ) : (
          <button type="button" className="btn btn-lg btn-circle btn-success" onClick={play} disabled={played} aria-label="Soʻzni eshitish">
            <Volume2 className="size-6" />
          </button>
        )}
        {mode === "dictation" ? <p className="mt-2 text-xs text-base-content/60">{played ? "Bir marta aytildi" : "Bos — soʻz faqat 1 marta aytiladi"}</p> : null}
        {mode === "dictation" && played && !altPlayed && state === "asking" ? (
          <button
            type="button"
            className="btn btn-ghost btn-xs mt-1"
            onClick={() => {
              // The browser voice's fault, not the learner's: one replay in another voice is free.
              setAltPlayed(true);
              speakLines([{ text: word.en }], { rate: 0.85, alternateVoice: true });
            }}
          >
            Ovoz noaniq eshitildimi? Boshqa ovozda eshit
          </button>
        ) : null}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          className="input input-bordered input-lg flex-1 font-mono"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={state !== "asking"}
          placeholder="Inglizcha yoz…"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
        {state === "asking" ? (
          <button type="submit" className="btn btn-primary btn-lg">
            ✓
          </button>
        ) : null}
      </form>
      {state === "asking" ? (
        <div className="flex justify-center gap-2">
          {!hintShown ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={showHint}>
              💡 Maslahat
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost btn-sm" onClick={giveUp}>
            🤷 Bilmayman — koʻrsat
          </button>
        </div>
      ) : null}
      {state === "asking" && hintShown ? (
        <Feedback tone="warning">
          <div>
            {lastWrong ? (
              <p>
                Notoʻgʻri: <span className="font-mono line-through">{lastWrong}</span>
              </p>
            ) : null}
            <p className={lastWrong ? "mt-1" : ""}>
              Maslahat: <span className="font-mono text-lg tracking-widest">{letterHint(word.en)}</span> ({word.en.length} ta harf)
              {mode === "dictation" ? " — maʼnosi: " + word.uz : ""}
            </p>
          </div>
        </Feedback>
      ) : null}
      {state === "correct" ? (
        <Feedback tone="success">
          ✅ {input.trim() || word.en} — {word.uz}
          {acceptedFor(word, mode).length > 1 ? ` (yana: ${acceptedFor(word, mode).filter((a) => a.toLowerCase() !== input.trim().toLowerCase()).join(", ")})` : ""}
        </Feedback>
      ) : null}
      {state === "revealed" ? (
        <Feedback tone="info">
          <div>
            <p className="flex items-center gap-2">
              <b className="font-mono text-2xl">{word.en}</b>
              <button type="button" className="btn btn-ghost btn-xs btn-square" onClick={() => sayWord(word.en)} aria-label="Eshitish">
                <Volume2 className="size-4" />
              </button>
              <span>— {word.uz}</span>
            </p>
            {lastWrong ? (
              <p className="mt-1">
                Sen yozding: <SpellingDiff expected={word.en} actual={lastWrong} />
              </p>
            ) : null}
            <p className="mt-1 text-xs">Bu soʻz “yodlanmoqda” roʻyxatiga qoʻshildi — eslatmada yana chiqadi. Hozir ovoz chiqarib 3 marta ayt.</p>
          </div>
        </Feedback>
      ) : null}
      {state !== "asking" ? (
        <button type="button" className="btn btn-primary w-fit self-end" onClick={next} autoFocus>
          Keyingi →
        </button>
      ) : null}
    </div>
  );
}

/** Goes through the round word by word; a word counts when the agent accepts the pronunciation. */
function PronounceDrill({ words, onFinish }: { words: VocabWord[]; onFinish: (correct: number) => void }): ReactNode {
  const [index, setIndex] = useState(0);
  const [passed, setPassed] = useState<string[]>([]);
  const word = words[index];
  if (!word) return null;

  function next(): void {
    if (index + 1 >= words.length) {
      onFinish(passed.length);
      return;
    }
    setIndex((i) => i + 1);
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <p className="text-center text-sm text-base-content/60">
        {index + 1} / {words.length} · ✔ {passed.length}
      </p>
      <WordPronounce
        key={word.en}
        word={word.en}
        meaningUz={word.uz}
        onJudged={(ok) => {
          if (ok) setPassed((p) => (p.includes(word.en) ? p : [...p, word.en]));
          else markUnknown(word);
        }}
      />
      <button type="button" className="btn btn-primary w-fit self-end" onClick={next}>
        {passed.includes(word.en) ? "Keyingi →" : "Oʻtkazib yuborish →"}
      </button>
    </div>
  );
}

const INTERVAL_OPTIONS = [1, 2, 5, 10];

function LearningPanel(): ReactNode {
  const [learning, setLearning] = useStored<LearningWord[]>(LEARNING_KEY, EMPTY_LEARNING);
  const [learned] = useStored<string[]>(LEARNED_KEY, EMPTY_LEARNED);
  const [reminder, setReminder] = useStored<ReminderSettings>(REMINDER_KEY, DEFAULT_REMINDER);
  return (
    <div className="card bg-base-100">
      <div className="card-body gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-4">
            <span>
              <span className="block text-2xl font-extrabold">{learning.length}</span>
              <span className="text-xs text-base-content/60">yodlanmoqda</span>
            </span>
            <span>
              <span className="block text-2xl font-extrabold text-success">{learned.length}</span>
              <span className="text-xs text-base-content/60">yodlandi</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="toggle toggle-sm toggle-success"
                checked={reminder.enabled}
                onChange={(e) => setReminder((r) => ({ ...r, enabled: e.target.checked }))}
              />
              Eslatma
            </label>
            <select
              className="select select-bordered select-xs"
              value={reminder.minutes}
              onChange={(e) => setReminder((r) => ({ ...r, minutes: Number(e.target.value) }))}
              disabled={!reminder.enabled}
              aria-label="Eslatma oraligʻi"
            >
              {INTERVAL_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  har {m} daqiqada
                </option>
              ))}
            </select>
          </div>
        </div>
        <VoicePicker />
        <p className="text-xs text-base-content/60">
          “Bilmadim” degan yoki xato yozgan soʻzlaring shu roʻyxatga tushadi va saytning qaysi boʻlimida boʻlsang ham burchakda chiqib turadi. Ketma-ket{" "}
          {MASTER_STREAK} marta bilsang — yodlangan hisoblanadi. (Mock imtihon paytida chiqmaydi.)
        </p>
        {learning.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {learning.slice(0, 40).map((w) => (
              <span key={w.en} className="badge badge-soft gap-1" title={w.uz}>
                {w.en}
                <span className="text-[10px] opacity-60">{"●".repeat(w.streak)}{"○".repeat(MASTER_STREAK - w.streak)}</span>
              </span>
            ))}
            {learning.length > 40 ? <span className="badge badge-ghost">+{learning.length - 40}</span> : null}
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setLearning([])}>
              Roʻyxatni tozalash
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function VocabHub(): ReactNode {
  const [unitId, setUnitId] = useState<string>("all");
  const [mode, setMode] = useState<Mode>("type");
  const [round, setRound] = useState<VocabWord[] | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const [result, setResult] = useState<number | null>(null);

  const pool = unitId === "all" ? ALL_WORDS : (TEACHER_VOCAB.find((u) => u.id === unitId)?.words ?? []);

  function start(): void {
    setRound(shuffle(pool).slice(0, ROUND_SIZE));
    setResult(null);
    setRoundKey((k) => k + 1);
  }

  const modeInfo = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <div className="space-y-4">
      <LearningPanel />
      <div className="card bg-base-100">
        <div className="card-body gap-3 p-4">
          <div role="tablist" className="tabs tabs-box w-fit flex-wrap">
            {MODES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  className={`tab gap-2 ${mode === m.id ? "tab-active" : ""}`}
                  onClick={() => {
                    setMode(m.id);
                    setRound(null);
                  }}
                >
                  <Icon className="size-4" /> {m.label}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-base-content/70">{modeInfo.text}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`btn btn-sm ${unitId === "all" ? "btn-primary" : "btn-outline"}`}
              onClick={() => {
                setUnitId("all");
                setRound(null);
              }}
            >
              Hammasi ({TEACHER_VOCAB.reduce((n, u) => n + u.words.length, 0)})
            </button>
            {TEACHER_VOCAB.map((u) => (
              <button
                key={u.id}
                type="button"
                className={`btn btn-sm ${unitId === u.id ? "btn-primary" : "btn-outline"}`}
                onClick={() => {
                  setUnitId(u.id);
                  setRound(null);
                }}
              >
                {u.title} ({u.words.length})
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card card-enter bg-base-100">
        <div className="card-body">
          {result !== null && round ? (
            <GameSummary score={result * 5} correct={result} total={round.length} onRestart={start} />
          ) : !round ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-lg font-semibold">
                {ROUND_SIZE} ta tasodifiy soʻz · {modeInfo.label}
              </p>
              <button type="button" className="btn btn-primary" onClick={start}>
                Boshlash
              </button>
            </div>
          ) : mode === "cards" ? (
            <Flashcards key={roundKey} words={round} onFinish={setResult} />
          ) : mode === "speak" ? (
            <PronounceDrill key={roundKey} words={round} onFinish={setResult} />
          ) : (
            <TypingGame key={roundKey} words={round} mode={mode} onFinish={setResult} />
          )}
          {round && result === null ? (
            <button type="button" className="btn btn-ghost btn-xs mt-4 w-fit gap-1 self-center" onClick={start}>
              <RotateCcw className="size-3" /> Yangi raund
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
