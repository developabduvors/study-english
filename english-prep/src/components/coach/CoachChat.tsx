"use client";

import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Bot, Brain, SendHorizontal, Trash2, User } from "lucide-react";
import { GRAMMAR_TOPICS, type GrammarTopic } from "@/data/grammar";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import { EMPTY_MOCKS, MOCKS_KEY, type MockResult } from "@/lib/mocks";
import {
  DEFAULT_SETTINGS,
  EMPTY_MISTAKES,
  EMPTY_PROGRESS,
  MISTAKES_KEY,
  PROGRESS_KEY,
  SETTINGS_KEY,
  SKILLS,
  percent,
  type Mistake,
  type Progress,
  type Settings,
} from "@/lib/progress";
import { useStored } from "@/lib/storage";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  memory?: string | null;
}

const CHAT_KEY = "ep.coach.v1";
const MEMORY_KEY = "ep.agentMemory.v1";
const EMPTY_CHAT: ChatMessage[] = [];
const EMPTY_MEMORY: string[] = [];
const MAX_STORED_MESSAGES = 60;
const CONTEXT_MESSAGES = 20;
const MAX_MEMORIES = 50;
const RECENT_MISTAKES = 15;
const MAX_SNAPSHOT_CHARS = 4000;
const MAX_MESSAGE_CHARS = 4000;

const QUICK_ACTIONS = [
  "Zaif tomonlarimni tahlil qilib, imtihongacha reja tuz",
  "Eng zaif grammatika mavzumdan 5 ta savol ber, bittadan",
  "Speaking Part 1 imtihonini oʻtkaz: menga savol ber",
  "Oxirgi xatolarimni tushuntir, lekin javobni darrov aytma",
  "Menga writing uchun bitta struktura oʻrgat va mashq ber",
];

/** Compact learner summary the agent receives with every message. */
function buildSnapshot(progress: Progress, mistakes: Mistake[], mocks: MockResult[], settings: Settings): string {
  const skills = SKILLS.map((s) => `${s}: ${progress.skills[s]?.total ? `${percent(progress.skills[s])}% (${progress.skills[s].total})` : "not started"}`).join(", ");
  const weak = Object.entries(progress.topics)
    .filter(([t, s]) => t in GRAMMAR_TOPICS && s.total >= 3)
    .sort((a, b) => percent(a[1]) - percent(b[1]))
    .slice(0, 5)
    .map(([t, s]) => `${GRAMMAR_TOPICS[t as GrammarTopic].title} ${percent(s)}%`)
    .join(", ");
  const recent = mistakes
    .slice(0, RECENT_MISTAKES)
    .map((m) => `- [${m.skill}] ${m.prompt} | learner: ${m.yourAnswer} | correct: ${m.correct}`)
    .join("\n");
  const mockLine = mocks
    .slice(-5)
    .map((m) => `${m.date}: L${m.listening} R${m.reading} G${m.grammar} = ${m.total}%`)
    .join("; ");
  return `Exam date: ${settings.examDate}. Today: ${new Date().toISOString().slice(0, 10)}.
Skill accuracy: ${skills}
Weakest grammar topics: ${weak || "not enough data"}
Mock results: ${mockLine || "none yet"}
Recent mistakes:
${recent || "none"}`;
}

/** Minimal markdown: **bold**, `code`, line breaks and "- " bullets. */
function RichText({ text }: { text: string }): ReactNode {
  return (
    <>
      {text.split("\n").map((line, i) => {
        const isBullet = /^\s*[-*•]\s+/.test(line);
        const content = line.replace(/^\s*[-*•]\s+/, "");
        const parts = content.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, j) => {
          if (part.startsWith("**") && part.endsWith("**")) return <b key={j}>{part.slice(2, -2)}</b>;
          if (part.startsWith("`") && part.endsWith("`")) return <code key={j} className="rounded bg-base-300 px-1 text-sm">{part.slice(1, -1)}</code>;
          return part;
        });
        if (isBullet) return <p key={i} className="pl-4 -indent-3">• {parts}</p>;
        return line.trim() === "" ? <div key={i} className="h-2" /> : <p key={i}>{parts}</p>;
      })}
    </>
  );
}

export function CoachChat(): ReactNode {
  const status = useAiStatus();
  const [messages, setMessages] = useStored<ChatMessage[]>(CHAT_KEY, EMPTY_CHAT);
  const [memories, setMemories] = useStored<string[]>(MEMORY_KEY, EMPTY_MEMORY);
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [mistakes] = useStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const [mocks] = useStored<MockResult[]>(MOCKS_KEY, EMPTY_MOCKS);
  const [settings] = useStored<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  /** `retry` re-sends the conversation as is (the last user message got no answer). */
  async function send(text: string, retry = false): Promise<void> {
    const content = text.trim().slice(0, MAX_MESSAGE_CHARS);
    if ((!content && !retry) || busy) return;
    const history: ChatMessage[] = retry ? messages : [...messages, { role: "user", content }];
    setMessages(history.slice(-MAX_STORED_MESSAGES));
    if (!retry) setInput("");
    setBusy(true);
    setError("");
    try {
      // Gemini requires the conversation to start with a user turn.
      const context = history.slice(-CONTEXT_MESSAGES);
      const firstUser = context.findIndex((m) => m.role === "user");
      const result = await ai.tutor(
        context.slice(firstUser).map(({ role, content: c }) => ({ role, content: c })),
        // The server rejects snapshots over 4000 chars; keep the start (skills, weak topics) when trimming.
        buildSnapshot(progress, mistakes, mocks, settings).slice(0, MAX_SNAPSHOT_CHARS),
        memories,
      );
      setMessages((prev) => [...prev, { role: "assistant" as const, content: result.reply, memory: result.memory }].slice(-MAX_STORED_MESSAGES));
      const newMemory = result.memory;
      if (newMemory) setMemories((prev) => [...prev, newMemory].slice(-MAX_MEMORIES));
    } catch (e) {
      setError(e instanceof AiError ? e.message : "AI xatosi");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    void send(input);
  }

  if (status && !status.provider) {
    return (
      <div className="card bg-base-100">
        <div className="card-body">
          <h2 className="card-title">AI ulanmagan</h2>
          <p>
            Loyiha papkasidagi <code className="rounded bg-base-200 px-1">.env.local</code> fayliga bepul kalitni qoʻy va serverni qayta ishga tushir:
          </p>
          <pre className="rounded-xl bg-base-200 p-3 text-sm">GEMINI_API_KEY=...{"\n"}# yoki{"\n"}GROQ_API_KEY=...</pre>
          <p className="text-sm text-base-content/60">Gemini kaliti: aistudio.google.com → Get API key. Groq kaliti: console.groq.com → API Keys.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
      <div className="card bg-base-100">
        <div className="card-body gap-0 p-0">
          <div className="flex h-[60vh] min-h-96 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
            {messages.length === 0 ? (
              <div className="m-auto max-w-md text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-teal-500/15 text-teal-600">
                  <Bot className="size-8" />
                </span>
                <h2 className="mt-3 text-xl font-bold">Salom! Men — sening AI ustozingman.</h2>
                <p className="mt-1 text-sm text-base-content/70">
                  Natijalaringni koʻrib turaman. Javobni darrov aytmayman — oʻylashga majbur qilaman. Pastdagi tugmalardan birini bos yoki savol yoz.
                </p>
              </div>
            ) : null}
            {messages.map((m, i) => (
              <div key={i} className={`chat ${m.role === "user" ? "chat-end" : "chat-start"}`}>
                <div className="chat-image">
                  <span className={`grid size-9 place-items-center rounded-full ${m.role === "user" ? "bg-primary/15 text-primary" : "bg-teal-500/15 text-teal-600"}`}>
                    {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
                  </span>
                </div>
                <div className={`chat-bubble text-sm leading-relaxed ${m.role === "user" ? "chat-bubble-primary" : "bg-base-200 text-base-content"}`}>
                  <RichText text={m.content} />
                </div>
                {m.memory ? (
                  <div className="chat-footer mt-1 flex items-center gap-1 text-xs text-teal-600">
                    <Brain className="size-3" /> Eslab qoldim: {m.memory}
                  </div>
                ) : null}
              </div>
            ))}
            {busy ? (
              <div className="chat chat-start">
                <div className="chat-bubble bg-base-200">
                  <span className="loading loading-dots loading-sm" />
                </div>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-base-300 p-3">
            {messages.length === 0 ? (
              <div className="mb-2 flex flex-wrap gap-2">
                {QUICK_ACTIONS.map((q) => (
                  <button key={q} type="button" className="btn btn-xs btn-outline h-auto py-1.5 text-left normal-case" onClick={() => void send(q)} disabled={busy}>
                    {q}
                  </button>
                ))}
              </div>
            ) : null}
            {error ? (
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-error">
                <span>{error}</span>
                {messages.at(-1)?.role === "user" ? (
                  <button type="button" className="btn btn-xs btn-outline btn-error" onClick={() => void send("", true)} disabled={busy}>
                    ↻ Qayta yuborish
                  </button>
                ) : null}
              </div>
            ) : null}
            <form onSubmit={submit} className="flex gap-2">
              <input
                className="input input-bordered flex-1"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Savolingni yoz (oʻzbekcha yoki inglizcha)…"
                disabled={busy}
              />
              <button type="submit" className="btn btn-primary btn-square" disabled={busy || input.trim() === ""} aria-label="Yuborish">
                <SendHorizontal className="size-5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card bg-base-100">
          <div className="card-body gap-2 p-4">
            <h3 className="flex items-center gap-2 font-bold">
              <Brain className="size-4 text-teal-600" /> Agent xotirasi ({memories.length})
            </h3>
            {memories.length === 0 ? (
              <p className="text-xs text-base-content/60">Suhbat davomida ustoz sen haqingdagi muhim narsalarni eslab qoladi.</p>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto text-xs">
                {memories
                  .slice()
                  .reverse()
                  .map((m, i) => (
                    <li key={i} className="rounded-lg bg-base-200 px-2 py-1">
                      {m}
                    </li>
                  ))}
              </ul>
            )}
            <p className="text-xs text-base-content/50">
              {status?.obsidian ? "📓 Obsidian'ga ham yoziladi: English Prep/Agent xotirasi.md" : "Obsidian ulanmagan — xotira faqat brauzerda."}
            </p>
          </div>
        </div>
        {messages.length > 0 ? (
          <button type="button" className="btn btn-ghost btn-sm w-full gap-2" onClick={() => setMessages([])}>
            <Trash2 className="size-4" /> Suhbatni tozalash
          </button>
        ) : null}
        <p className="px-1 text-xs text-base-content/50">Model: {status?.provider ? `${status.provider} · ${status.model}` : "…"}</p>
      </aside>
    </div>
  );
}
