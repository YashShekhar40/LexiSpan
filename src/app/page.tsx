"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  analyzeIntervals,
  DEFAULT_INTERVALS,
  downloadJson,
  generateRandomIntervals,
  resetIdCounter,
  toAnalysisSnapshot,
  validateIntervals,
} from "@/lib";
import type { Interval } from "@/lib/types";
import { IntervalInputPanel } from "@/components/IntervalInputPanel";
import { TimelineEditor } from "@/components/TimelineEditor";
import { GraphVisualization } from "@/components/GraphVisualization";
import { AlgorithmDebugger } from "@/components/AlgorithmDebugger";
import { ComparisonPanel } from "@/components/ComparisonPanel";
import {
  MetricsPanel,
  type HighlightMode,
} from "@/components/MetricsPanel";

const isStaticMode = process.env.NEXT_PUBLIC_STATIC_MODE === "true";

export default function HomePage() {
  const [intervals, setIntervals] = useState<Interval[]>(DEFAULT_INTERVALS);
  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [highlightMode, setHighlightMode] = useState<HighlightMode>("none");
  const [apiStatus, setApiStatus] = useState<"idle" | "ok" | "error" | "static">(
    isStaticMode ? "static" : "idle",
  );

  useEffect(() => {
    resetIdCounter(DEFAULT_INTERVALS.length);
    if (isStaticMode) return;

    fetch("/api/health")
      .then((r) => (r.ok ? setApiStatus("ok") : setApiStatus("error")))
      .catch(() => setApiStatus("error"));
  }, []);

  const validation = useMemo(() => validateIntervals(intervals), [intervals]);

  const analysis = useMemo(() => {
    if (!validation.valid) return null;
    try {
      return analyzeIntervals(intervals);
    } catch {
      return null;
    }
  }, [intervals, validation.valid]);

  useEffect(() => {
    setStepIndex(0);
    setAutoPlay(false);
  }, [intervals]);

  const step = analysis?.lexDfs.steps[stepIndex] ?? null;

  const highlightIds = useMemo(() => {
    if (!analysis || highlightMode === "none") return new Set<string>();
    if (highlightMode === "mis") return new Set(analysis.mis.intervalIds);
    if (highlightMode === "mvc") return new Set(analysis.mvc.intervalIds);
    if (highlightMode === "clique")
      return new Set(analysis.maxClique.intervalIds);
    return new Set(analysis.graph.intervals.map((i) => i.id));
  }, [analysis, highlightMode]);

  const highlightVertexIds = useMemo(() => {
    if (!analysis || highlightMode === "none") return new Set<string>();
    if (highlightMode === "mis") return new Set(analysis.mis.vertexIds);
    if (highlightMode === "mvc") return new Set(analysis.mvc.vertexIds);
    if (highlightMode === "clique")
      return new Set(analysis.maxClique.vertexIds);
    return new Set(analysis.graph.vertices.keys());
  }, [analysis, highlightMode]);

  const onGenerate = useCallback((count: number) => {
    setIntervals(generateRandomIntervals(count));
    setHighlightMode("none");
  }, []);

  const onIntervalsChange = useCallback((next: Interval[]) => {
    setIntervals(next);
  }, []);

  const exportAnalysis = useCallback(() => {
    if (!analysis) return;
    const snapshot = toAnalysisSnapshot(analysis);
    downloadJson(snapshot, `lexispan-${Date.now()}.json`);
  }, [analysis]);

  return (
    <div className="app-shell">
      <header className="hero-bar">
        <div className="hero-brand">
          <p className="brand-mark">LexiSpan</p>
          <h1>Interval Graphs via Lexicographic DFS</h1>
          <p className="hero-sub">
            Construct overlap graphs from 1D intervals, run Lex-DFS, and solve
            MIS, vertex cover, max clique, and optimal coloring in near-linear
            time.
          </p>
        </div>
        <div className="hero-actions">
          <span
            className={`api-badge ${apiStatus === "ok" || apiStatus === "static" ? "ok" : apiStatus === "error" ? "err" : ""}`}
            title={
              apiStatus === "static"
                ? "Client-side analysis (static build)"
                : "Backend API status"
            }
          >
            {apiStatus === "static"
              ? "Client ●"
              : `API ${apiStatus === "ok" ? "●" : apiStatus === "error" ? "○" : "…"}`}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={!analysis}
            onClick={exportAnalysis}
          >
            Export JSON
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setIntervals(DEFAULT_INTERVALS);
              resetIdCounter(DEFAULT_INTERVALS.length);
              setHighlightMode("none");
            }}
          >
            Reset demo
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onGenerate(8)}
          >
            Random set
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="col-side">
          <IntervalInputPanel
            intervals={intervals}
            onChange={onIntervalsChange}
            onGenerate={onGenerate}
          />
          <MetricsPanel
            analysis={analysis}
            highlightMode={highlightMode}
            onHighlightModeChange={setHighlightMode}
          />
          <ComparisonPanel analysis={analysis} />
        </aside>

        <main className="col-main">
          <TimelineEditor
            intervals={intervals}
            analysis={analysis}
            highlightIds={highlightIds}
            onChange={onIntervalsChange}
            showColors={highlightMode === "color" || highlightMode === "none"}
          />
          <div className="main-split">
            <GraphVisualization
              analysis={analysis}
              step={step}
              highlightVertexIds={highlightVertexIds}
              highlightMode={highlightMode}
            />
            <AlgorithmDebugger
              analysis={analysis}
              stepIndex={stepIndex}
              onStepIndexChange={setStepIndex}
              autoPlay={autoPlay}
              onAutoPlayChange={setAutoPlay}
            />
          </div>
        </main>
      </div>

      <footer className="app-footer">
        <span>
          Chordal / interval identities: χ(G) = ω(G), |MVC| = |V| − α(G)
        </span>
        <span className="mono">
          {isStaticMode
            ? "Client-side engine · GitHub Pages"
            : "POST /api/analyze · GET /api/health"}
        </span>
      </footer>
    </div>
  );
}
