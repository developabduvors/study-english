"use client";

import { useMemo } from "react";
import { TEACHER_STRUCTURES } from "@/data/teacher";
import { DEFAULT_STRUCTURES, type Structure } from "@/data/writing";
import { useStored } from "@/lib/storage";

export const CUSTOM_STRUCTURES_KEY = "ep.structures.v1";
const EMPTY_STRUCTURES: Structure[] = [];
const TEACHER_MARKED: Structure[] = TEACHER_STRUCTURES.map((s) => ({ ...s, custom: true }));

export interface StructuresState {
  /** Structures the learner added by hand (editable). */
  mine: Structure[];
  /** Teacher's structures: the learner's own + the built-in teacher templates. */
  custom: Structure[];
  all: Structure[];
  setCustom: (updater: Structure[] | ((prev: Structure[]) => Structure[])) => void;
}

/** Teacher's structures first, then the general built-in ones. */
export function useStructures(): StructuresState {
  const [mine, setCustom] = useStored<Structure[]>(CUSTOM_STRUCTURES_KEY, EMPTY_STRUCTURES);
  return useMemo(() => {
    const custom = [...mine, ...TEACHER_MARKED];
    return { mine, custom, all: [...custom, ...DEFAULT_STRUCTURES], setCustom };
  }, [mine, setCustom]);
}
