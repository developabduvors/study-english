"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import { WRITING_TOPICS, type Structure } from "@/data/writing";
import { addMistake, recordAnswer } from "@/lib/progress";
import { pickRandom } from "@/lib/text";
import { checkOwnSentence } from "@/lib/writing-check";
import { Feedback } from "../ui";
import { useStructures } from "./useStructures";

const EXAMPLE_AFTER_TRIES = 2;

interface Challenge {
  structure: Structure;
  topic: string;
}

export function OwnSentence(): ReactNode {
  const { all, custom } = useStructures();
  const [onlyMine, setOnlyMine] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [text, setText] = useState("");
  const [tries, setTries] = useState(0);
  const [problems, setProblems] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [done, setDone] = useState(0);

  const source = onlyMine && custom.length > 0 ? custom : all;

  function newChallenge(structure?: Structure): void {
    setChallenge({ structure: structure ?? pickRandom(source), topic: pickRandom(WRITING_TOPICS) });
    setText("");
    setTries(0);
    setProblems([]);
    setSuccess(false);
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!challenge || success || text.trim() === "") return;
    const result = checkOwnSentence(challenge.structure, text);
    if (result.ok) {
      recordAnswer("writing", "own-sentence", tries === 0);
      setSuccess(true);
      setProblems([]);
      setDone((d) => d + 1);
      return;
    }
    if (tries === 0) {
      addMistake({
        id: `wo-${challenge.structure.id}`,
        skill: "writing",
        topic: "own-sentence",
        prompt: `Shu struktura bilan gap yoz: ${challenge.structure.pattern}`,
        correct: challenge.structure.example || challenge.structure.pattern,
        yourAnswer: text,
        noteUz: result.problems.join(" "),
        selfCheck: true,
      });
    }
    setTries((t) => t + 1);
    setProblems(result.problems);
  }

  return (
    <div className="card card-enter bg-base-100">
      <div className="card-body gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title">✍️ Oʻz gapingni tuz</h2>
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="checkbox checkbox-sm" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} disabled={custom.length === 0} />
              Faqat ustoz strukturalari
            </label>
            <span className="badge badge-primary">✔ {done}</span>
          </div>
        </div>
        <p className="text-sm text-base-content/70">
          Senga struktura va mavzu beriladi. <b>Oʻzing</b> gap yozasan. Tayyor javob yoʻq — tizim struktura, bosh harf, nuqta va uzunlikni tekshiradi.
          Namuna faqat {EXAMPLE_AFTER_TRIES} urinishdan keyin yoki toʻgʻri yozganingdan soʻng ochiladi.
        </p>

        {!challenge ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => newChallenge()}>
              🎲 Tasodifiy struktura
            </button>
            <select
              className="select select-bordered"
              defaultValue=""
              onChange={(e) => {
                const picked = all.find((s) => s.id === e.target.value);
                if (picked) newChallenge(picked);
              }}
            >
              <option value="" disabled>
                yoki strukturani tanla…
              </option>
              {all.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.custom ? "⭐ " : ""}
                  {s.pattern}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <div className="rounded-box bg-base-200 p-4">
              <p className="font-mono text-xl font-semibold text-primary">{challenge.structure.pattern}</p>
              <p className="text-sm">{challenge.structure.meaningUz}</p>
              <p className="mt-2">
                Mavzu: <span className="badge badge-secondary">{challenge.topic}</span>
              </p>
            </div>
            <form onSubmit={submit} className="space-y-2">
              <textarea
                className="textarea textarea-bordered w-full text-lg"
                rows={3}
                value={text}
                disabled={success}
                onChange={(e) => setText(e.target.value)}
                placeholder="Gapingni shu yerga yoz…"
                spellCheck={false}
              />
              {!success ? (
                <button type="submit" className="btn btn-primary">
                  Tekshirish
                </button>
              ) : null}
            </form>

            {problems.length > 0 ? (
              <Feedback tone="warning">
                <ul className="list-inside list-disc">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </Feedback>
            ) : null}
            {success ? (
              <Feedback tone="success">
                ✅ Struktura toʻgʻri ishlatildi! Grammatikani oʻzing yana bir bor oʻqib chiq: feʼl zamoni toʻgʻrimi? he/she bilan -s bormi?
              </Feedback>
            ) : null}
            {(success || tries >= EXAMPLE_AFTER_TRIES) && challenge.structure.example ? (
              <p className="text-sm italic text-base-content/70">Namuna: {challenge.structure.example}</p>
            ) : null}
            <div className="flex gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => newChallenge()}>
                Keyingi struktura →
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => newChallenge(challenge.structure)}>
                Shu struktura, boshqa mavzu
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
