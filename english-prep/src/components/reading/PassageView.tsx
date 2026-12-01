"use client";

import { useCallback, useState, type ReactNode } from "react";
import { TFNG_HELP_UZ, type ReadingPassage, type ReadingQuestion } from "@/data/reading";
import { addMistake, recordAnswer } from "@/lib/progress";
import { isAnswerCorrect } from "@/lib/text";
import { Countdown } from "../Countdown";
import { WordPopover } from "../pronunciation/WordPopover";
import { Feedback } from "../ui";

const MAX_TRIES = 3;
const TFNG_OPTIONS = ["TRUE", "FALSE", "NOT GIVEN"];

type Status = "open" | "correct" | "revealed";

interface QuestionState {
  value: string;
  tries: number;
  status: Status;
  explainOpen: boolean;
}

const EMPTY_STATE: QuestionState = { value: "", tries: 0, status: "open", explainOpen: false };

function acceptedAnswers(q: ReadingQuestion): string[] {
  return [q.answer, ...(q.accept ?? [])];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const WORD_PATTERN = /([A-Za-z]+(?:'[a-z]+)?)/;

/** Splits text into tappable words (for pronunciation) while keeping punctuation as plain text. */
function clickableWords(text: string, keyPrefix: string, onWord?: (word: string) => void): ReactNode {
  if (!onWord) return text;
  return text.split(WORD_PATTERN).map((part, i) =>
    i % 2 === 1 ? (
      <span
        key={`${keyPrefix}-${i}`}
        role="button"
        tabIndex={0}
        onClick={() => onWord(part)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onWord(part);
        }}
        className="cursor-pointer rounded decoration-primary/40 decoration-dotted underline-offset-4 hover:bg-primary/10 hover:underline"
      >
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function highlight(text: string, keywords: string[], onWord?: (word: string) => void): ReactNode {
  if (keywords.length === 0) return clickableWords(text, "t", onWord);
  const pattern = new RegExp(`(${keywords.map(escapeRegex).join("|")})`, "gi");
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded bg-warning/60 px-0.5">
        {clickableWords(part, `m${i}`, onWord)}
      </mark>
    ) : (
      <span key={i}>{clickableWords(part, `p${i}`, onWord)}</span>
    ),
  );
}

interface PassageViewProps {
  passage: ReadingPassage;
  mode: "practice" | "exam";
  onFinish?: (correct: number, total: number) => void;
}

export function PassageView({ passage, mode, onFinish }: PassageViewProps): ReactNode {
  const [states, setStates] = useState<Record<string, QuestionState>>({});
  const [hintParagraphs, setHintParagraphs] = useState<number[]>([]);
  const [hintKeywords, setHintKeywords] = useState<string[]>([]);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [speakWord, setSpeakWord] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isExam = mode === "exam";
  const stateOf = (id: string): QuestionState => states[id] ?? EMPTY_STATE;

  function patch(id: string, update: Partial<QuestionState>): void {
    setStates((prev) => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY_STATE), ...update } }));
  }

  function checkPractice(q: ReadingQuestion, value: string): void {
    const current = stateOf(q.id);
    if (current.status !== "open" || value.trim() === "") return;
    if (isAnswerCorrect(value, acceptedAnswers(q))) {
      recordAnswer("reading", q.type, current.tries === 0);
      patch(q.id, { value, status: "correct" });
      return;
    }
    if (current.tries === 0) {
      addMistake({
        id: `r-${q.id}`,
        skill: "reading",
        topic: q.type,
        prompt: `${passage.title}: ${q.text}`,
        correct: q.answer,
        accepted: acceptedAnswers(q),
        options: q.type === "tfng" ? TFNG_OPTIONS : q.options,
        yourAnswer: value,
        noteUz: q.explainUz,
      });
    }
    const tries = current.tries + 1;
    if (tries === 1) setHintParagraphs((p) => (p.includes(q.paragraph) ? p : [...p, q.paragraph]));
    if (tries === 2) setHintKeywords((k) => [...new Set([...k, ...q.keywords])]);
    if (tries >= MAX_TRIES) {
      recordAnswer("reading", q.type, false);
      patch(q.id, { value, tries, status: "revealed" });
      return;
    }
    patch(q.id, { value: q.type === "gap" ? "" : value, tries });
  }

  const submitExam = useCallback(() => {
    if (submitted) return;
    let correct = 0;
    passage.questions.forEach((q) => {
      const ok = isAnswerCorrect(states[q.id]?.value ?? "", acceptedAnswers(q));
      if (ok) correct += 1;
      recordAnswer("reading", q.type, ok);
    });
    setSubmitted(true);
    onFinish?.(correct, passage.questions.length);
  }, [onFinish, passage.questions, states, submitted]);

  const handleTimeUp = useCallback(() => {
    setTimeUp(true);
    if (isExam) submitExam();
  }, [isExam, submitExam]);

  function choose(q: ReadingQuestion, value: string): void {
    if (isExam) {
      if (!submitted) patch(q.id, { value });
      return;
    }
    checkPractice(q, value);
  }

  const answeredCount = passage.questions.filter((q) => stateOf(q.id).status !== "open").length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <article className="card bg-base-100 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <div className="card-body">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="card-title text-2xl">{passage.title}</h2>
            <div className="flex items-center gap-2">
              <span className="badge badge-outline">{passage.level}</span>
              <Countdown seconds={passage.minutes * 60} running={!submitted} onDone={handleTimeUp} warnAt={120} />
            </div>
          </div>
          {timeUp && !isExam ? <Feedback tone="warning">⏰ Vaqt tugadi! Imtihonda shu yerda toʻxtatishardi. Davom etishing mumkin, lekin tezlikni oshir.</Feedback> : null}
          {passage.paragraphs.map((paragraph, i) => (
            <p
              key={i}
              className={`rounded-box p-2 leading-relaxed transition-colors ${hintParagraphs.includes(i) ? "bg-warning/15 ring-2 ring-warning/50" : ""}`}
            >
              <span className="mr-2 font-bold text-base-content/40">{String.fromCharCode(65 + i)}</span>
              {highlight(paragraph, hintKeywords, isExam ? undefined : setSpeakWord)}
            </p>
          ))}
          {!isExam ? <p className="text-xs text-base-content/50">💬 Oʻqishni bilmagan soʻzingni bos — eshitasan va talaffuz qilib koʻrasan.</p> : null}
          {speakWord ? <WordPopover word={speakWord} onClose={() => setSpeakWord(null)} /> : null}
          {!isExam ? (
            <div className="mt-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGlossaryOpen((o) => !o)}>
                📖 {glossaryOpen ? "Lugʻatni yopish" : "Qiyin soʻzlar (avval kontekstdan taxmin qil!)"}
              </button>
              {glossaryOpen ? (
                <ul className="mt-2 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
                  {passage.glossary.map((g) => (
                    <li key={g.word}>
                      <b>{g.word}</b> — {g.uz}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </article>

      <section className="space-y-3">
        <details className="collapse-arrow collapse bg-base-100">
          <summary className="collapse-title text-sm font-semibold">❓ TRUE / FALSE / NOT GIVEN farqi nima?</summary>
          <div className="collapse-content text-sm">{TFNG_HELP_UZ}</div>
        </details>

        {passage.questions.map((q, i) => {
          const st = stateOf(q.id);
          const examResult = submitted ? isAnswerCorrect(st.value, acceptedAnswers(q)) : null;
          const locked = isExam ? submitted : st.status !== "open";
          const options = q.type === "tfng" ? TFNG_OPTIONS : q.options ?? [];
          return (
            <div
              key={q.id}
              className={`card bg-base-100 ${st.status === "correct" || examResult === true ? "ring-2 ring-success" : ""} ${st.status === "revealed" || examResult === false ? "ring-2 ring-error" : ""}`}
            >
              <div className="card-body gap-2 p-4">
                <p className="font-medium">
                  <span className="mr-2 text-base-content/50">{i + 1}.</span>
                  {q.text}
                </p>

                {q.type === "gap" ? (
                  <GapInput
                    disabled={locked}
                    initial={isExam ? st.value : ""}
                    isExam={isExam}
                    onSubmit={(value) => choose(q, value)}
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {options.map((option) => (
                      <button
                        key={option}
                        type="button"
                        disabled={locked || (!isExam && st.tries > 0 && st.value === option)}
                        onClick={() => choose(q, option)}
                        className={`btn btn-sm normal-case ${st.value === option ? (isExam && !submitted ? "btn-primary" : st.status === "correct" ? "btn-success" : "btn-outline btn-error") : "btn-outline"}`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}

                {!isExam && st.status === "open" ? (
                  <button type="button" className="btn btn-ghost btn-xs w-fit" onClick={() => patch(q.id, { explainOpen: !st.explainOpen })}>
                    🤔 Savolni tushunmadim
                  </button>
                ) : null}
                {!isExam && st.explainOpen && st.status === "open" ? <Feedback tone="info">{q.explainUz}</Feedback> : null}

                {!isExam && st.status === "open" && st.tries === 1 ? (
                  <Feedback tone="warning">
                    Notoʻgʻri. Maslahat: javob <b>{String.fromCharCode(65 + q.paragraph)}</b> paragrafda (sariq). Uni sekin qayta oʻqi.
                  </Feedback>
                ) : null}
                {!isExam && st.status === "open" && st.tries === 2 ? (
                  <Feedback tone="warning">Yana xato. Kalit soʻzlar matnda belgilandi — atrofidagi gapni soʻzma-soʻz solishtir. Oxirgi urinish!</Feedback>
                ) : null}
                {st.status === "correct" ? <Feedback tone="success">✅ Toʻgʻri!</Feedback> : null}
                {st.status === "revealed" ? (
                  <Feedback tone="error">
                    ❌ Javob: <b>{q.answer}</b>. {q.explainUz}
                  </Feedback>
                ) : null}
                {examResult === false ? (
                  <p className="text-sm text-error">
                    Javob: <b>{q.answer}</b> {st.value ? `(sen: ${st.value})` : "(boʻsh)"}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}

        {isExam && !submitted ? (
          <button type="button" className="btn btn-primary w-full" onClick={submitExam}>
            Javoblarni topshirish
          </button>
        ) : null}
        {!isExam ? (
          <p className="text-right text-sm text-base-content/60">
            Bajarildi: {answeredCount} / {passage.questions.length}
          </p>
        ) : null}
      </section>
    </div>
  );
}

function GapInput({
  disabled,
  initial,
  isExam,
  onSubmit,
}: {
  disabled: boolean;
  initial: string;
  isExam: boolean;
  onSubmit: (value: string) => void;
}): ReactNode {
  const [value, setValue] = useState(initial);
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
        if (!isExam) setValue("");
      }}
    >
      <input
        className="input input-bordered input-sm flex-1"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          setValue(e.target.value);
          if (isExam) onSubmit(e.target.value);
        }}
        placeholder="Bitta soʻz"
        autoComplete="off"
        spellCheck={false}
      />
      {!isExam ? (
        <button type="submit" className="btn btn-sm btn-primary" disabled={disabled}>
          Tekshir
        </button>
      ) : null}
    </form>
  );
}
