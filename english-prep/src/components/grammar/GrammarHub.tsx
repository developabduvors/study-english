"use client";

import { useState, type ReactNode } from "react";
import { BookMarked, Infinity as InfinityIcon, Puzzle, Search, Zap } from "lucide-react";
import { GRAMMAR_TOPICS, GRAMMAR_TOPIC_IDS, type GrammarTopic } from "@/data/grammar";
import { ai } from "@/lib/ai/client";
import { toBank, usePools } from "@/lib/bank";
import { EMPTY_PROGRESS, PROGRESS_KEY, percent, type Progress } from "@/lib/progress";
import { useStored } from "@/lib/storage";
import { AiButton } from "../AiButton";
import { EndlessQuiz } from "./EndlessQuiz";
import { ErrorHunter } from "./ErrorHunter";
import { TenseRace } from "./TenseRace";
import { WordOrder } from "./WordOrder";

type Game = "endless" | "race" | "hunter" | "order" | "rules";

const GAMES: { id: Game; label: string; icon: typeof Zap }[] = [
  { id: "endless", label: "Cheksiz test", icon: InfinityIcon },
  { id: "race", label: "Tense Race", icon: Zap },
  { id: "hunter", label: "Error Hunter", icon: Search },
  { id: "order", label: "Word Order", icon: Puzzle },
  { id: "rules", label: "Qoidalar", icon: BookMarked },
];

const AI_GRAMMAR_COUNT = 10;
const AI_ERROR_COUNT = 5;
const AVOID_SAMPLE = 30;
const WEAK_LIMIT = 4;

function weakTopics(progress: Progress): GrammarTopic[] {
  return GRAMMAR_TOPIC_IDS.filter((t) => (progress.topics[t]?.total ?? 0) >= 3)
    .sort((a, b) => percent(progress.topics[a]) - percent(progress.topics[b]))
    .slice(0, WEAK_LIMIT);
}

export function GrammarHub(): ReactNode {
  const [game, setGame] = useState<Game>("endless");
  const [topic, setTopic] = useState<GrammarTopic | "all">("all");
  const [round, setRound] = useState(0);
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const pools = usePools();

  const aiCount = pools.bank.grammar.filter((g) => topic === "all" || g.topic === topic).length;

  async function generate(): Promise<string> {
    const weak = topic === "all" ? weakTopics(progress) : [];
    const avoid = pools.grammar
      .filter((g) => topic === "all" || g.topic === topic)
      .slice(0, AVOID_SAMPLE)
      .map((g) => g.sentence);
    const options = { topic: topic === "all" ? undefined : topic, weakTopics: weak.length > 0 ? weak : undefined, avoid };
    const [choices, errors] = await Promise.all([
      ai.grammar({ ...options, count: AI_GRAMMAR_COUNT }),
      ai.errors({ ...options, count: AI_ERROR_COUNT }).catch(() => []),
    ]);
    toBank.grammar(choices);
    toBank.errors(errors);
    setRound((r) => r + 1);
    return `+${choices.length} ta savol, +${errors.length} ta “xatoni top” qoʻshildi${weak.length > 0 ? " (zaif mavzularingdan)" : ""}.`;
  }

  return (
    <div className="space-y-4">
      <div className="card bg-base-100">
        <div className="card-body gap-3 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div role="tablist" className="tabs tabs-box w-fit flex-wrap">
              {GAMES.map((g) => {
                const Icon = g.icon;
                return (
                  <button key={g.id} type="button" role="tab" className={`tab gap-2 ${game === g.id ? "tab-active" : ""}`} onClick={() => setGame(g.id)}>
                    <Icon className="size-4" /> {g.label}
                  </button>
                );
              })}
            </div>
            {game !== "rules" && game !== "endless" ? (
              <select
                className="select select-bordered w-full md:w-72"
                value={topic}
                onChange={(e) => setTopic(e.target.value as GrammarTopic | "all")}
                aria-label="Mavzu"
              >
                <option value="all">Barcha mavzular (aralash)</option>
                {GRAMMAR_TOPIC_IDS.map((id) => (
                  <option key={id} value={id}>
                    {GRAMMAR_TOPICS[id].title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
          {game !== "rules" && game !== "endless" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3">
              <p className="text-sm text-base-content/60">
                Savollar banki: {pools.grammar.filter((g) => topic === "all" || g.topic === topic).length} ta ({aiCount} tasi AI yaratgan)
              </p>
              <AiButton label={topic === "all" ? "Zaif mavzularimdan yangi savollar" : "Shu mavzudan yangi savollar"} onRun={generate} />
            </div>
          ) : null}
        </div>
      </div>

      {game === "endless" ? <EndlessQuiz /> : null}
      {/* key resets the game when the topic or the question bank changes */}
      {game === "race" ? <TenseRace key={`${topic}-${round}`} topic={topic} items={pools.grammar} /> : null}
      {game === "hunter" ? <ErrorHunter key={`${topic}-${round}`} topic={topic} items={pools.errors} /> : null}
      {game === "order" ? <WordOrder key={topic} topic={topic} /> : null}
      {game === "rules" ? (
        <div className="grid gap-3 md:grid-cols-2">
          {GRAMMAR_TOPIC_IDS.map((id) => {
            const stat = progress.topics[id];
            const info = GRAMMAR_TOPICS[id];
            return (
              <div key={id} className="card bg-base-100">
                <div className="card-body gap-2 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="card-title text-lg">{info.title}</h3>
                    {stat ? (
                      <span className={`badge badge-soft ${percent(stat) >= 75 ? "badge-success" : percent(stat) >= 50 ? "badge-warning" : "badge-error"}`}>
                        {percent(stat)}% · {stat.total}
                      </span>
                    ) : (
                      <span className="badge badge-ghost">hali yoʻq</span>
                    )}
                  </div>
                  <p className="rounded-lg bg-violet-500/10 px-3 py-2 font-mono text-xs text-violet-700 dark:text-violet-300">{info.formula}</p>
                  <p className="text-sm">{info.ruleUz}</p>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline mt-1 w-fit"
                    onClick={() => {
                      setTopic(id);
                      setGame("race");
                    }}
                  >
                    Shu mavzuda oʻynash
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
