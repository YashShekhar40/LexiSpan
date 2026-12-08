import type { Interval } from "./types";
import { buildIntervalGraph } from "./interval-graph";
import { runLexDfs, perfectEliminationOrdering } from "./lex-dfs";
import {
  colorByPeo,
  colorIntervalGraph,
  maximumClique,
  maximumIndependentSet,
  minimumVertexCover,
} from "./solvers";
import type { AnalysisResult } from "./types";
import { validateIntervals } from "./validation";

let idCounter = 0;

export function resetIdCounter(seed = 0): void {
  idCounter = seed;
}

export function nextIntervalId(): string {
  idCounter += 1;
  return `i${idCounter}`;
}

/** Return an `i<n>` ID guaranteed not to collide with `existing`. */
export function nextUniqueIntervalId(existing: readonly Interval[]): string {
  const used = new Set(existing.map((iv) => iv.id));
  let id = nextIntervalId();
  while (used.has(id)) {
    id = nextIntervalId();
  }
  return id;
}

/** Return an alphabetic label (A..Z, A1..) not already used in `existing`. */
export function nextUniqueLabel(existing: readonly Interval[]): string {
  const used = new Set(existing.map((iv) => iv.label));
  for (let i = 0; ; i++) {
    const candidate =
      String.fromCharCode(65 + (i % 26)) +
      (i >= 26 ? String(Math.floor(i / 26)) : "");
    if (!used.has(candidate)) return candidate;
  }
}

export function createInterval(
  start: number,
  end: number,
  label?: string,
  id?: string,
): Interval {
  const s = Math.min(start, end);
  const e = Math.max(start, end);
  const intervalId = id ?? nextIntervalId();
  return {
    id: intervalId,
    label: label ?? intervalId.toUpperCase(),
    start: s,
    end: e,
  };
}

export interface ParsedIntervalLines {
  intervals: Interval[];
  invalidLines: string[];
}

/**
 * Parse lines like "1 5", "[2, 8]", "A: 0-10", "Task 1: [1.5, 4.2]".
 * Returns both parsed intervals and any non-empty lines that failed to parse.
 */
export function parseIntervalLines(text: string): ParsedIntervalLines {
  const lines = text
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

  const intervals: Interval[] = [];
  const invalidLines: string[] = [];
  let localId = 0;
  const allocId = () => `i${++localId}`;

  for (const line of lines) {
    const labeled = line.match(
      /^([A-Za-z0-9_.\- ]+?)\s*[:=]\s*\[?\s*(-?\d+(?:\.\d+)?)\s*(?:[,:\-]|\s+)\s*(-?\d+(?:\.\d+)?)\s*\]?$/,
    );
    if (labeled) {
      intervals.push(
        createInterval(
          Number(labeled[2]),
          Number(labeled[3]),
          labeled[1].trim(),
          allocId(),
        ),
      );
      continue;
    }

    const bare = line.match(
      /^\[?\s*(-?\d+(?:\.\d+)?)\s*(?:[,:\-]|\s+)\s*(-?\d+(?:\.\d+)?)\s*\]?$/,
    );
    if (bare) {
      const id = allocId();
      intervals.push(
        createInterval(Number(bare[1]), Number(bare[2]), id.toUpperCase(), id),
      );
      continue;
    }

    invalidLines.push(line);
  }

  return { intervals, invalidLines };
}

/** Parse lines like "1 5", "[2, 8]", "A: 0-10". */
export function parseIntervalInput(text: string): Interval[] {
  return parseIntervalLines(text).intervals;
}

export function generateRandomIntervals(
  count: number,
  rangeMax = 100,
  minLength = 5,
  maxLength = 30,
): Interval[] {
  const clampedCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const intervals: Interval[] = [];
  for (let i = 0; i < clampedCount; i++) {
    const length =
      minLength + Math.random() * Math.max(0, maxLength - minLength);
    const start = Math.random() * Math.max(0, rangeMax - length);
    const end = start + length;
    const label =
      String.fromCharCode(65 + (i % 26)) +
      (i >= 26 ? String(Math.floor(i / 26)) : "");
    intervals.push(
      createInterval(
        Math.round(start * 10) / 10,
        Math.round(end * 10) / 10,
        label,
        `i${i + 1}`,
      ),
    );
  }
  return intervals;
}

export const DEFAULT_INTERVALS: Interval[] = (() => {
  resetIdCounter(0);
  return [
    createInterval(1, 5, "A"),
    createInterval(2, 8, "B"),
    createInterval(6, 10, "C"),
    createInterval(9, 14, "D"),
    createInterval(11, 16, "E"),
    createInterval(3, 12, "F"),
    createInterval(15, 20, "G"),
  ];
})();

/**
 * Full analysis pipeline: graph → Lex-DFS → MIS / MVC / clique / coloring.
 */
export function analyzeIntervals(intervals: Interval[]): AnalysisResult {
  const check = validateIntervals(intervals);
  if (!check.valid) {
    throw new Error(check.errors.join(" "));
  }

  const graph = buildIntervalGraph(intervals);
  const lexDfs = runLexDfs(graph);
  const peo = perfectEliminationOrdering(lexDfs.ordering);
  const mis = maximumIndependentSet(graph);
  const mvc = minimumVertexCover(graph, mis);
  const maxClique = maximumClique(graph);
  // Prefer PEO greedy (chordal-optimal) and cross-check with interval greedy.
  const peoColoring = colorByPeo(graph, peo);
  const intervalColoring = colorIntervalGraph(graph, lexDfs.ordering);
  const coloring =
    peoColoring.chromaticNumber <= intervalColoring.chromaticNumber
      ? peoColoring
      : intervalColoring;

  return { graph, lexDfs, mis, mvc, maxClique, coloring };
}
