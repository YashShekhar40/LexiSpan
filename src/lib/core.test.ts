import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  analyzeIntervals,
  buildIntervalGraph,
  colorByPeo,
  colorIntervalGraph,
  createInterval,
  generateRandomIntervals,
  maximumClique,
  maximumIndependentSet,
  minimumVertexCover,
  nextUniqueIntervalId,
  nextUniqueLabel,
  parseIntervalInput,
  parseIntervalLines,
  perfectEliminationOrdering,
  resetIdCounter,
  runLexDfs,
  toAnalysisSnapshot,
  validateIntervals,
} from "./index";

describe("interval graph", () => {
  it("connects overlapping intervals only", () => {
    resetIdCounter(0);
    const intervals = [
      createInterval(0, 2, "A"),
      createInterval(1, 3, "B"),
      createInterval(5, 7, "C"),
    ];
    const g = buildIntervalGraph(intervals);
    assert.equal(g.edges.length, 1);
    assert.equal(g.adjacency.get("v-i1")!.has("v-i2"), true);
    assert.equal(g.adjacency.get("v-i1")!.has("v-i3"), false);
  });

  it("treats closed endpoint touch as overlap", () => {
    resetIdCounter(0);
    const intervals = [createInterval(0, 2, "A"), createInterval(2, 4, "B")];
    const g = buildIntervalGraph(intervals);
    assert.equal(g.edges.length, 1);
  });
});

describe("solvers", () => {
  it("computes MIS via earliest finish greedy", () => {
    resetIdCounter(0);
    const intervals = [
      createInterval(1, 4, "A"),
      createInterval(3, 5, "B"),
      createInterval(6, 8, "C"),
      createInterval(7, 10, "D"),
    ];
    const g = buildIntervalGraph(intervals);
    const mis = maximumIndependentSet(g);
    assert.equal(mis.size, 2);
    const mvc = minimumVertexCover(g, mis);
    assert.equal(mvc.size, 4 - 2);
  });

  it("max clique equals peak overlap and PEO coloring is optimal", () => {
    resetIdCounter(0);
    const intervals = [
      createInterval(0, 10, "A"),
      createInterval(1, 3, "B"),
      createInterval(2, 5, "C"),
      createInterval(8, 12, "D"),
    ];
    const g = buildIntervalGraph(intervals);
    const clique = maximumClique(g);
    assert.equal(clique.size, 3);
    const coloring = colorIntervalGraph(g);
    assert.equal(coloring.chromaticNumber, clique.size);

    const lex = runLexDfs(g);
    const peo = perfectEliminationOrdering(lex.ordering);
    const peoColoring = colorByPeo(g, peo);
    assert.equal(peoColoring.chromaticNumber, clique.size);
  });

  it("produces valid optimal coloring across random interval graphs", () => {
    for (let trial = 0; trial < 10; trial++) {
      const intervals = generateRandomIntervals(14);
      const a = analyzeIntervals(intervals);
      assert.equal(a.mvc.size + a.mis.size, a.graph.vertices.size);
      assert.equal(a.coloring.chromaticNumber, a.maxClique.size);
      for (const edge of a.graph.edges) {
        assert.notEqual(
          a.coloring.coloring[edge.source],
          a.coloring.coloring[edge.target],
        );
      }
    }
  });
});

describe("lex-dfs", () => {
  it("orders all vertices including disconnected components", () => {
    resetIdCounter(0);
    const intervals = [
      createInterval(1, 5, "A"),
      createInterval(2, 8, "B"),
      createInterval(20, 25, "C"),
      createInterval(22, 26, "D"),
    ];
    const g = buildIntervalGraph(intervals);
    const result = runLexDfs(g, "v-i3");
    assert.equal(result.ordering.length, 4);
    assert.equal(result.ordering[0], "v-i3");
    assert.equal(result.steps.at(-1)?.type, "complete");
  });

  it("prefers vertices adjacent to more recently visited neighbors", () => {
    resetIdCounter(0);
    // A overlaps B, C, X; B overlaps C (not X). Start at A (t=1), then B (t=2):
    // C gets [2, 1], X gets [1]. Backtracking to A must pick C over X.
    const intervals = [
      createInterval(0, 10, "A"),
      createInterval(8, 15, "B"),
      createInterval(9, 12, "C"),
      createInterval(1, 3, "X"),
    ];
    const g = buildIntervalGraph(intervals);
    const result = runLexDfs(g, "v-i1");
    assert.equal(result.ordering[0], "v-i1");
    // B (i2) vs X (i4): tie broken by vertex id -> v-i2 (B) visited before C and X
    assert.equal(result.ordering[1], "v-i2");
    assert.equal(result.ordering[2], "v-i3");
    assert.equal(result.ordering[3], "v-i4");
  });
});

describe("parsers, generators, and validation", () => {
  it("parses multiple interval formats and reports invalid lines", () => {
    const { intervals, invalidLines } = parseIntervalLines(
      "A: [1, 5]\nTask-2: 2.5 - 8.5\n[-3, 0]; 10 12\nbad line here",
    );
    assert.equal(intervals.length, 4);
    assert.equal(intervals[0].label, "A");
    assert.equal(intervals[1].label, "Task-2");
    assert.equal(intervals[2].start, -3);
    assert.equal(intervals[3].end, 12);
    assert.deepEqual(invalidLines, ["bad line here"]);

    assert.equal(parseIntervalInput("A: 1 4").length, 1);
  });

  it("generates unique IDs and labels without collisions", () => {
    resetIdCounter(0);
    const existing = [createInterval(0, 2, "A", "i1")];
    const nextId = nextUniqueIntervalId(existing);
    assert.notEqual(nextId, "i1");
    assert.equal(nextUniqueLabel(existing), "B");
  });

  it("validates finite numbers, duplicate ids, and warnings", () => {
    const bad = validateIntervals([
      { id: "i1", label: "A", start: Number.NaN, end: 5 },
      { id: "i1", label: "A", start: 2, end: 2 },
    ]);
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.some((e) => e.includes("Duplicate interval id")));
    assert.ok(bad.errors.some((e) => e.includes("finite")));

    const warnCheck = validateIntervals([
      createInterval(3, 3, "A", "i1"),
      createInterval(4, 6, "A", "i2"),
    ]);
    assert.equal(warnCheck.valid, true);
    assert.equal(warnCheck.warnings.length, 2);
  });
});

describe("analyzeIntervals and serialization", () => {
  it("returns consistent metrics and snapshot", () => {
    resetIdCounter(0);
    const intervals = [
      createInterval(1, 5, "A"),
      createInterval(2, 8, "B"),
      createInterval(6, 10, "C"),
      createInterval(9, 14, "D"),
    ];
    const a = analyzeIntervals(intervals);
    assert.equal(a.mvc.size + a.mis.size, a.graph.vertices.size);
    assert.equal(a.coloring.chromaticNumber, a.maxClique.size);

    const snap = toAnalysisSnapshot(a);
    assert.equal(snap.vertexCount, 4);
    assert.equal(snap.lexDfsOrdering.length, 4);
    assert.equal(snap.perfectEliminationOrdering.length, 4);
    assert.equal(snap.coloring.chromaticNumber, a.maxClique.size);
  });

  it("rejects empty interval list", () => {
    const check = validateIntervals([]);
    assert.equal(check.valid, false);
    assert.throws(() => analyzeIntervals([]));
  });
});
