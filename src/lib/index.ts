export type {
  Interval,
  Vertex,
  Edge,
  IntervalGraph,
  LexDfsStep,
  LexDfsResult,
  MisResult,
  MvcResult,
  MaxCliqueResult,
  ColoringResult,
  AnalysisResult,
} from "./types";
export { VERTEX_PALETTE } from "./types";

export {
  intervalsOverlap,
  buildIntervalGraph,
  getIntervalForVertex,
  vertexIdsToIntervalIds,
} from "./interval-graph";

export { runLexDfs, perfectEliminationOrdering } from "./lex-dfs";

export {
  maximumIndependentSet,
  minimumVertexCover,
  maximumClique,
  colorIntervalGraph,
  colorByPeo,
} from "./solvers";

export {
  createInterval,
  parseIntervalInput,
  parseIntervalLines,
  generateRandomIntervals,
  analyzeIntervals,
  DEFAULT_INTERVALS,
  resetIdCounter,
  nextIntervalId,
  nextUniqueIntervalId,
  nextUniqueLabel,
} from "./generators";
export type { ParsedIntervalLines } from "./generators";

export { validateIntervals } from "./validation";
export type { ValidationResult } from "./validation";

export { toAnalysisSnapshot, downloadJson } from "./serialize";
export type { AnalysisSnapshot } from "./serialize";
