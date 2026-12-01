"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { speakLines } from "@/lib/speech";
import { WordPronounce } from "./WordPronounce";

/** Floating card for a tapped word: hears it straight away, then lets the learner practise saying it. */
export function WordPopover({ word, onClose }: { word: string; onClose: () => void }): ReactNode {
  useEffect(() => {
    speakLines([{ text: word }], { rate: 0.9 });
  }, [word]);

  // Portal: parent cards use transforms (animations), which would trap a fixed-position popover inside them.
  return createPortal(
    <div className="toast toast-end toast-bottom z-50">
      <div className="card card-enter w-80 border-primary/40 bg-base-100 shadow-2xl">
        <div className="card-body gap-2 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Talaffuz</span>
            <button type="button" className="btn btn-ghost btn-xs btn-square" onClick={onClose} aria-label="Yopish">
              <X className="size-4" />
            </button>
          </div>
          {/* key: a new word starts with a clean state */}
          <WordPronounce key={word} word={word.toLowerCase()} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
