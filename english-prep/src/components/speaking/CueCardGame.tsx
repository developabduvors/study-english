"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CueCard } from "@/data/speaking";
import { ai } from "@/lib/ai/client";
import { toBank, usePools } from "@/lib/bank";
import { useRecognizer, useStopwatch } from "@/lib/hooks";
import { recordAnswer } from "@/lib/progress";
import { analyseSpeech, type SpeechAnalysis } from "@/lib/speaking-check";
import { pickRandom } from "@/lib/text";
import { AiButton } from "../AiButton";
import { Countdown } from "../Countdown";
import { SpeakingAiFeedback } from "./SpeakingAiFeedback";

const PREP_SECONDS = 60;
const SPEAK_SECONDS = 120;
const TARGET_WORDS = 120;
const TARGET_WPM = 80;
const TARGET_CONNECTORS = 5;

type Phase = "intro" | "prep" | "speak" | "result";

export function CueCardGame(): ReactNode {
  const recognizer = useRecognizer();
  const pools = usePools();
  const [card, setCard] = useState<CueCard | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [notes, setNotes] = useState("");
  const [round, setRound] = useState(0);
  const elapsed = useStopwatch(phase === "speak");
  const { start: startRecognizer, stop: stopRecognizer } = recognizer;

  const beginSpeaking = useCallback(() => {
    setPhase("speak");
    startRecognizer();
  }, [startRecognizer]);

  const finishSpeaking = useCallback(() => {
    stopRecognizer();
    setPhase("result");
  }, [stopRecognizer]);

  const isAnalysable = phase === "result" && !recognizer.listening;
  const analysis = useMemo<SpeechAnalysis | null>(
    () => (isAnalysable ? analyseSpeech(recognizer.text, Math.max(elapsed, 1)) : null),
    [isAnalysable, recognizer.text, elapsed],
  );

  // Record each finished talk once.
  const recordedRoundRef = useRef(-1);
  useEffect(() => {
    if (!analysis || recordedRoundRef.current === round) return;
    recordedRoundRef.current = round;
    recordAnswer("speaking", "cue-card", analysis.words >= TARGET_WORDS && analysis.connectors.length >= TARGET_CONNECTORS);
  }, [analysis, round]);

  function startCard(next: CueCard): void {
    setCard(next);
    setNotes("");
    setRound((r) => r + 1);
    recognizer.reset();
    setPhase("prep");
  }

  function newCard(): void {
    startCard(pickRandom(pools.cueCards.filter((c) => c.id !== card?.id)));
  }

  async function aiCard(): Promise<string> {
    const created = toBank.cueCard(await ai.cueCard({ avoid: pools.cueCards.map((c) => c.topic) }));
    startCard(created);
    return "Yangi karta tayyor!";
  }

  if (!recognizer.supported && phase === "intro") {
    return (
      <div className="alert alert-warning">
        Cue card mashqi uchun mikrofon va Google Chrome / Edge kerak. Telefonda ham Chrome orqali ishlaydi.
      </div>
    );
  }

  if (!card || phase === "intro") {
    return (
      <div className="card bg-base-100">
        <div className="card-body">
          <h2 className="card-title">🎤 Cue card (Part 2)</h2>
          <p>
            1 daqiqa tayyorgarlik (qisqa eslatma yoz), keyin <b>2 daqiqa toʻxtamasdan gapir</b>. Oxirida: nechta soʻz aytding, tezliging, nechta bogʻlovchi
            ishlatding va “um/uh” soni koʻrsatiladi.
          </p>
          <div className="flex flex-wrap items-start gap-2">
            <button type="button" className="btn btn-primary w-fit" onClick={newCard}>
              🎲 Karta olish ({pools.cueCards.length})
            </button>
            <AiButton label="AI: yangi karta" onRun={aiCard} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-base-100">
      <div className="card-body gap-3">
        <div className="rounded-box border-2 border-primary p-4">
          <p className="text-xl font-semibold">{card.topic}</p>
          <p className="mt-1 text-sm">You should say:</p>
          <ul className="list-inside list-disc">
            {card.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="mt-1 text-sm">and explain why.</p>
        </div>

        {phase === "prep" ? (
          <>
            <div className="flex items-center justify-between">
              <span className="font-semibold">Tayyorgarlik — qisqa kalit soʻzlar yoz (toʻliq gap emas!)</span>
              <Countdown key={`prep-${round}`} seconds={PREP_SECONDS} running onDone={beginSpeaking} warnAt={10} />
            </div>
            <textarea className="textarea textarea-bordered w-full" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="park – near home – trees, lake – walk with friends – quiet…" />
            <button type="button" className="btn btn-error w-fit" onClick={beginSpeaking}>
              🎙 Hozir gapirishni boshlash
            </button>
          </>
        ) : null}

        {phase === "speak" ? (
          <>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold">
                <span className="loading loading-bars loading-sm text-error" /> Gapir! Toʻxtama.
              </span>
              <Countdown key={`speak-${round}`} seconds={SPEAK_SECONDS} running onDone={finishSpeaking} warnAt={20} />
            </div>
            {notes ? <p className="whitespace-pre-wrap rounded-box bg-base-200 p-2 text-sm">{notes}</p> : null}
            <div className="min-h-24 rounded-box bg-base-200 p-3">
              {recognizer.text} <span className="text-base-content/50">{recognizer.interim}</span>
            </div>
            <button type="button" className="btn btn-neutral w-fit" onClick={finishSpeaking}>
              ⏹ Tugatdim
            </button>
          </>
        ) : null}

        {phase === "result" ? (
          <>
            <div className="rounded-box bg-base-200 p-3 text-sm">{recognizer.text || "(hech narsa eshitilmadi — mikrofonni tekshir)"}</div>
            {analysis ? (
              <div className="stats stats-vertical border border-base-300 sm:stats-horizontal">
                <Stat label="Soʻzlar" value={analysis.words} target={`maqsad ${TARGET_WORDS}+`} ok={analysis.words >= TARGET_WORDS} />
                <Stat label="Tezlik" value={`${analysis.wordsPerMinute}/min`} target={`maqsad ${TARGET_WPM}+`} ok={analysis.wordsPerMinute >= TARGET_WPM} />
                <Stat label="Bogʻlovchilar" value={analysis.connectors.length} target={`maqsad ${TARGET_CONNECTORS}+`} ok={analysis.connectors.length >= TARGET_CONNECTORS} />
                <Stat label="um / uh" value={analysis.fillers} target="kamroq — yaxshi" ok={analysis.fillers <= 3} />
              </div>
            ) : null}
            {analysis ? (
              <ul className="list-inside list-disc text-sm">
                {analysis.connectors.length > 0 ? <li>Ishlatgan bogʻlovchilaring: {analysis.connectors.join(", ")}</li> : null}
                {analysis.connectors.length < TARGET_CONNECTORS ? <li>Koʻproq bogʻla: because, so, but, for example, after that, also.</li> : null}
                {analysis.repeatedAnd > 8 ? <li>“and” {analysis.repeatedAnd} marta — oʻrniga “also”, “then”, “after that” ishlat.</li> : null}
                {analysis.words < TARGET_WORDS ? <li>Har bir punkt uchun 2–3 gap ayt: nima? qanday? nega? misol.</li> : null}
                <li>Shu kartani yana bir marta gapir — ikkinchi urinish doim yaxshiroq chiqadi.</li>
              </ul>
            ) : null}
            <SpeakingAiFeedback key={round} task={`${card.topic} You should say: ${card.points.join("; ")}`} transcript={recognizer.text} />
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setRound((r) => r + 1);
                  recognizer.reset();
                  setPhase("prep");
                }}
              >
                Shu kartani qayta
              </button>
              <button type="button" className="btn btn-primary" onClick={newCard}>
                Yangi karta →
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Stat({ label, value, target, ok }: { label: string; value: ReactNode; target: string; ok: boolean }): ReactNode {
  return (
    <div className="stat">
      <div className="stat-title">{label}</div>
      <div className={`stat-value text-2xl ${ok ? "text-success" : "text-warning"}`}>{value}</div>
      <div className="stat-desc">{target}</div>
    </div>
  );
}
