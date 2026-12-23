export interface MockResult {
  date: string;
  listening: number;
  reading: number;
  grammar: number;
  total: number;
  /** Content ids used in this mock, so the next one picks different material. */
  usedIds?: string[];
}

export const MOCKS_KEY = "ep.mocks.v1";
export const EMPTY_MOCKS: MockResult[] = [];
