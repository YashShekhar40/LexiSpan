/**
 * Core data structures for Interval Graphs and Lex-DFS analysis.
 */

/** Closed interval [start, end] on the real line. */
export interface Interval {
  id: string;
  label: string;
  start: number;
  end: number;
}

/** Vertex in the interval graph (one per interval). */
export interface Vertex {
  id: string;
  label: string;
  intervalId: string;
  /** Adjacency list of neighbor vertex ids. */
  neighbors: Set<string>;
}

/** Undirected edge between two vertices (overlapping intervals). */
export interface Edge {
  id: string;
  source: string;
  target: string;
}

/** Constructed interval graph. */
export interface IntervalGraph {
  vertices: Map<string, Vertex>;
  edges: Edge[];
  intervals: Interval[];
  /** Adjacency matrix keyed by vertex id for O(1) lookups. */
  adjacency: Map<string, Set<string>>;
}

/** A single step recorded during Lex-DFS for the debugger. */
export type LexDfsEventType =
  | "init"
  | "select"
  | "visit"
  | "label_update"
  | "backtrack"
  | "complete";

export interface LexDfsStep {
  index: number;
  type: LexDfsEventType;
  /** Vertex involved in this step (if any). */
  vertexId?: string;
  /** Current partial ordering (vertex ids). */
  ordering: string[];
  /** Lexicographic labels: vertexId -> label tokens (higher = preferred). */
  labels: Record<string, number[]>;
  /** Current DFS stack. */
  stack: string[];
  /** Vertices already visited. */
  visited: string[];
  message: string;
}

export interface LexDfsResult {
  /** Perfect elimination-style vertex ordering produced by Lex-DFS. */
  ordering: string[];
  steps: LexDfsStep[];
}

/** Solver outputs. */
export interface MisResult {
  vertexIds: string[];
  intervalIds: string[];
  size: number;
}

export interface MvcResult {
  vertexIds: string[];
  intervalIds: string[];
  size: number;
}

export interface MaxCliqueResult {
  /** Size of the maximum clique (= chromatic number for interval graphs). */
  size: number;
  /** Coordinate (or midpoint) where peak overlap occurs. */
  peakAt: number;
  /** Interval ids participating in a maximum clique witness. */
  intervalIds: string[];
  vertexIds: string[];
}

export interface ColoringResult {
  /** vertexId -> color index (0-based). */
  coloring: Record<string, number>;
  chromaticNumber: number;
  /** Color classes: color index -> vertex ids. */
  colorClasses: string[][];
}

export interface AnalysisResult {
  graph: IntervalGraph;
  lexDfs: LexDfsResult;
  mis: MisResult;
  mvc: MvcResult;
  maxClique: MaxCliqueResult;
  coloring: ColoringResult;
}

/** Palette for interval / vertex coloring in the UI. */
export const VERTEX_PALETTE = [
  "#0d9488", // teal
  "#ea580c", // orange
  "#2563eb", // blue
  "#ca8a04", // amber
  "#db2777", // pink
  "#16a34a", // green
  "#7c3aed", // violet
  "#0891b2", // cyan
  "#dc2626", // red
  "#4f46e5", // indigo
] as const;
