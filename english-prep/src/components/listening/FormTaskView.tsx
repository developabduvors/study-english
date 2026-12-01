"use client";

import { useState, type ReactNode } from "react";
import type { FormTask } from "@/data/listening";
import { recordAnswer } from "@/lib/progress";
import { isAnswerCorrect } from "@/lib/text";
import { Feedback, SpellingDiff } from "../ui";
import { AudioPlayer } from "./AudioPlayer";
import { ListeningHelp } from "./ListeningHelp";

interface FormTaskViewProps {
  task: FormTask;
  maxPlays: number;
  rate: number;
  /** In exam mode the result is reported to the parent instead of being explained. */
  onFinish?: (correct: number, total: number) => void;
}

export function FormTaskView({ task, maxPlays, rate, onFinish }: FormTaskViewProps): ReactNode {
  const [values, setValues] = useState<string[]>(() => task.fields.map(() => ""));
  const [checked, setChecked] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [revealed, setRevealed] = useState<number[]>([]);
  /** Fields that were wrong at submission — the score is frozen, but they can be fixed after replaying. */
  const [wrongAtCheck, setWrongAtCheck] = useState<number[]>([]);

  const results = task.fields.map((field, i) => isAnswerCorrect(values[i], field.accept, { compact: field.compact }));
  const score = checked ? task.fields.length - wrongAtCheck.length : results.filter(Boolean).length;

  function check(): void {
    results.forEach((ok) => recordAnswer("listening", "form", ok));
    setWrongAtCheck(results.flatMap((ok, i) => (ok ? [] : [i])));
    setChecked(true);
    onFinish?.(results.filter(Boolean).length, task.fields.length);
  }

  /** After checking (practice only) a wrong field stays editable until it is fixed or revealed. */
  const canFix = (i: number): boolean => checked && !onFinish && wrongAtCheck.includes(i) && !results[i] && !revealed.includes(i);

  return (
    <div className="space-y-4">
      <p className="text-sm">{task.instructionUz}</p>
      <AudioPlayer lines={task.lines} maxPlays={maxPlays} rate={rate} unlocked={checked && !onFinish} />

      <div className="card bg-base-100">
        <div className="card-body gap-3">
          <h3 className="card-title">{task.title}</h3>
          {task.fields.map((field, i) => {
            const [before, after] = field.label.split("______");
            return (
              <div key={field.label} className="flex flex-col gap-1">
                <label className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base-content/60">{i + 1}.</span>
                  <span>{before}</span>
                  <input
                    className={`input input-bordered input-sm w-44 font-mono ${checked ? (results[i] ? "input-success" : "input-error") : ""}`}
                    value={values[i]}
                    disabled={checked && !canFix(i)}
                    placeholder={canFix(i) ? "qayta eshit va tuzat" : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => setValues((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                  />
                  <span>{after}</span>
                </label>
                {checked && !onFinish && wrongAtCheck.includes(i) && results[i] && !revealed.includes(i) ? (
                  <p className="ml-8 text-sm text-success">✅ Endi toʻgʻri — qayta eshitib oʻzing topding! (ball oʻzgarmaydi)</p>
                ) : null}
                {checked && !results[i] && !onFinish ? (
                  <div className="ml-8 space-y-1 text-sm">
                    {revealed.includes(i) ? (
                      <p>
                        Toʻgʻri: <b className="font-mono">{field.accept[0]}</b>
                        {values[i].trim() ? (
                          <span className="ml-3">
                            Sening imloing: <SpellingDiff expected={field.accept[0]} actual={values[i]} />
                          </span>
                        ) : (
                          <span className="ml-3 text-error">(boʻsh qoldirding — IELTSʼda har doim nimadir yoz!)</span>
                        )}
                      </p>
                    ) : (
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="text-error">❌ Notoʻgʻri — avval qayta eshitib, oʻzing top.</span>
                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => setRevealed((r) => [...r, i])}>
                          Javobni koʻrsat
                        </button>
                      </p>
                    )}
                    <ListeningHelp lines={task.lines} question={field.label} correct={field.accept[0]} answer={values[i]} />
                  </div>
                ) : null}
              </div>
            );
          })}

          {!checked ? (
            <button type="button" className="btn btn-primary mt-2 w-fit" onClick={check}>
              Javoblarni topshirish
            </button>
          ) : null}
        </div>
      </div>

      {checked && !onFinish ? (
        <>
          <Feedback tone={score === task.fields.length ? "success" : score >= task.fields.length / 2 ? "warning" : "error"}>
            Natija: {score} / {task.fields.length}. {score < task.fields.length ? "Endi audioni qayta eshit va xatolaringni oʻzing top. Qiynalsang — har bir xato yonidagi “Yordam”ni bos." : "Ajoyib!"}
          </Feedback>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowScript((s) => !s)}>
            {showScript ? "Skriptni yashirish" : "📄 Skriptni koʻrish"}
          </button>
          {showScript ? (
            <div className="space-y-1 rounded-box bg-base-200 p-4 text-sm">
              {task.lines.map((line, i) => (
                <p key={i}>
                  <b>{line.speaker === "B" ? "Caller" : "Staff"}:</b> {line.text}
                </p>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
