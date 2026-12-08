import type { Interval } from "./types";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/** Validate interval list before graph construction. */
export function validateIntervals(intervals: Interval[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (intervals.length === 0) {
    errors.push("At least one interval is required.");
  }

  const ids = new Set<string>();
  const labels = new Set<string>();
  for (const iv of intervals) {
    if (ids.has(iv.id)) {
      errors.push(`Duplicate interval id "${iv.id}".`);
    }
    ids.add(iv.id);

    if (!Number.isFinite(iv.start) || !Number.isFinite(iv.end)) {
      errors.push(`${iv.label}: start and end must be finite numbers.`);
      continue;
    }
    if (iv.start > iv.end) {
      errors.push(`${iv.label}: start (${iv.start}) must be ≤ end (${iv.end}).`);
    }
    if (iv.end - iv.start < 0.01) {
      warnings.push(`${iv.label}: very short interval (degenerate).`);
    }
    if (labels.has(iv.label)) {
      warnings.push(`Duplicate label "${iv.label}" — labels should be unique.`);
    }
    labels.add(iv.label);
  }

  if (intervals.length > 50) {
    warnings.push(
      `${intervals.length} intervals may slow graph rendering (recommended ≤ 50).`,
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}
