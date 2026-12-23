"use client";

import { useState, type ReactNode } from "react";
import { Eye, Sparkles } from "lucide-react";

export interface FeedbackError {
  quote: string;
  category: string;
  hintUz: string;
  correction: string;
}

const CATEGORY_LABEL: Record<string, string> = {
  grammar: "Grammatika",
  spelling: "Imlo",
  punctuation: "Tinish belgisi",
  vocabulary: "Soʻz tanlash",
  structure: "Struktura",
};

function ErrorRow({ error, index }: { error: FeedbackError; index: number }): ReactNode {
  const [shown, setShown] = useState(false);
  return (
    <li className="rounded-xl border border-base-300 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-base-content/50">{index + 1}</span>
        <span className="badge badge-sm badge-soft badge-error">{CATEGORY_LABEL[error.category] ?? error.category}</span>
        <span className="text-error line-through decoration-2">“{error.quote}”</span>
      </div>
      <p className="mt-1 text-sm">💡 {error.hintUz}</p>
      {shown ? (
        <p className="mt-1 text-sm">
          ✅ <b className="text-success">{error.correction}</b>
        </p>
      ) : (
        <button type="button" className="btn btn-ghost btn-xs mt-1 gap-1" onClick={() => setShown(true)}>
          <Eye className="size-3.5" /> Avval oʻzing oʻyla, keyin toʻgʻrisini koʻr
        </button>
      )}
    </li>
  );
}

interface AiFeedbackCardProps {
  score: number;
  summaryUz: string;
  errors: FeedbackError[];
  children?: ReactNode;
}

export function AiFeedbackCard({ score, summaryUz, errors, children }: AiFeedbackCardProps): ReactNode {
  const tone = score >= 7 ? "text-success" : score >= 5 ? "text-warning" : "text-error";
  return (
    <div className="card card-enter border-secondary/40 bg-base-100">
      <div className="card-body gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-secondary/15 text-secondary">
            <Sparkles className="size-5" />
          </span>
          <div className="flex-1">
            <h3 className="font-bold">AI imtihonchi</h3>
            <p className="text-xs text-base-content/60">Taxminiy baho — ustoz bahosi oʻrnini bosmaydi</p>
          </div>
          <p className={`text-3xl font-extrabold ${tone}`}>
            {score}
            <span className="text-base text-base-content/40">/10</span>
          </p>
        </div>
        <p className="text-sm">{summaryUz}</p>
        {errors.length > 0 ? (
          <>
            <h4 className="font-semibold">Xatolar ({errors.length})</h4>
            <ul className="space-y-2">
              {errors.map((error, i) => (
                <ErrorRow key={`${error.quote}-${i}`} error={error} index={i} />
              ))}
            </ul>
          </>
        ) : null}
        {children}
      </div>
    </div>
  );
}
