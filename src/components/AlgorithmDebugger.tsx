"use client";

import { useCallback, useEffect } from "react";
import type { AnalysisResult, LexDfsStep } from "@/lib/types";

interface AlgorithmDebuggerProps {
  analysis: AnalysisResult | null;
  stepIndex: number;
  onStepIndexChange: (index: number) => void;
  autoPlay?: boolean;
  onAutoPlayChange?: (playing: boolean) => void;
}

export function AlgorithmDebugger({
  analysis,
  stepIndex,
  onStepIndexChange,
  autoPlay = false,
  onAutoPlayChange,
}: AlgorithmDebuggerProps) {
  const steps = analysis?.lexDfs.steps ?? [];
  const step: LexDfsStep | null = steps[stepIndex] ?? null;
  const max = Math.max(0, steps.length - 1);

  function labelOf(id: string): string {
    return analysis?.graph.vertices.get(id)?.label ?? id;
  }

  const stopAutoPlay = useCallback(() => {
    onAutoPlayChange?.(false);
  }, [onAutoPlayChange]);

  const startAutoPlay = useCallback(() => {
    onAutoPlayChange?.(true);
  }, [onAutoPlayChange]);

  useEffect(() => {
    if (!autoPlay || steps.length === 0) return;

    if (stepIndex >= max) {
      stopAutoPlay();
      return;
    }

    const t = setTimeout(() => {
      onStepIndexChange(stepIndex + 1);
    }, 650);

    return () => clearTimeout(t);
  }, [autoPlay, stepIndex, max, steps.length, onStepIndexChange, stopAutoPlay]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLButtonElement
      ) {
        return;
      }
      if (e.key === "ArrowRight" && stepIndex < max) {
        e.preventDefault();
        stopAutoPlay();
        onStepIndexChange(stepIndex + 1);
      }
      if (e.key === "ArrowLeft" && stepIndex > 0) {
        e.preventDefault();
        stopAutoPlay();
        onStepIndexChange(stepIndex - 1);
      }
      if (e.key === " ") {
        e.preventDefault();
        if (autoPlay) stopAutoPlay();
        else startAutoPlay();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepIndex, max, autoPlay, onStepIndexChange, stopAutoPlay, startAutoPlay]);

  return (
    <section className="panel flex flex-col gap-3">
      <header className="panel-header">
        <h2>Lex-DFS Debugger</h2>
        <p>
          Step through label updates, visits, and backtracks. Keys: ← → Space
        </p>
      </header>

      {!analysis || steps.length === 0 ? (
        <div className="empty-state">Run analysis to inspect Lex-DFS</div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={stepIndex <= 0}
              onClick={() => {
                stopAutoPlay();
                onStepIndexChange(0);
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={stepIndex <= 0}
              onClick={() => {
                stopAutoPlay();
                onStepIndexChange(Math.max(0, stepIndex - 1));
              }}
            >
              Prev
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={stepIndex >= max}
              onClick={() => {
                stopAutoPlay();
                onStepIndexChange(Math.min(max, stepIndex + 1));
              }}
            >
              Next
            </button>
            <button
              type="button"
              className={`btn-secondary ${autoPlay ? "ring-2 ring-[var(--accent)]" : ""}`}
              onClick={() => (autoPlay ? stopAutoPlay() : startAutoPlay())}
            >
              {autoPlay ? "Pause" : "Auto-play"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={stepIndex >= max}
              onClick={() => {
                stopAutoPlay();
                onStepIndexChange(max);
              }}
            >
              End
            </button>
            <span className="mono text-sm text-[var(--muted)]">
              Step {stepIndex + 1} / {steps.length}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={max}
            value={stepIndex}
            aria-label="Lex-DFS step scrubber"
            onChange={(e) => {
              stopAutoPlay();
              onStepIndexChange(Number(e.target.value));
            }}
            className="w-full accent-[var(--accent)]"
          />

          {step && (
            <div className="debug-card">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`step-tag step-${step.type}`}>{step.type}</span>
                {step.vertexId && (
                  <span className="mono text-sm">
                    focus: {labelOf(step.vertexId)}
                  </span>
                )}
              </div>
              <p className="debug-message">{step.message}</p>

              <dl className="debug-meta">
                <div>
                  <dt>Ordering</dt>
                  <dd className="mono">
                    {step.ordering.length
                      ? step.ordering.map(labelOf).join(" → ")
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Stack</dt>
                  <dd className="mono">
                    {step.stack.length
                      ? step.stack.map(labelOf).join(" · ")
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Visited</dt>
                  <dd className="mono">
                    {step.visited.length
                      ? step.visited.map(labelOf).join(", ")
                      : "—"}
                  </dd>
                </div>
              </dl>

              <div className="label-table-wrap">
                <table className="label-table">
                  <thead>
                    <tr>
                      <th>Vertex</th>
                      <th>Lex label</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(step.labels)
                      .sort(([a], [b]) =>
                        labelOf(a).localeCompare(labelOf(b), undefined, {
                          numeric: true,
                        }),
                      )
                      .map(([id, lab]) => (
                        <tr
                          key={id}
                          className={
                            step.vertexId === id ? "row-active" : undefined
                          }
                        >
                          <td className="mono">{labelOf(id)}</td>
                          <td className="mono">
                            {lab.length ? `[${lab.join(", ")}]` : "∅"}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
