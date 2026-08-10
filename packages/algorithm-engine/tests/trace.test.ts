import { describe, expect, it } from "vitest";
import {
  AlgorithmDomainError,
  arraySnapshotReducer,
  createArraySnapshot,
  validateEventSequence,
  validateTrace,
  type AlgorithmEvent,
} from "../src";

describe("trace validation", () => {
  it("accepts ordered unique events whose final snapshot matches replay", () => {
    const initial = createArraySnapshot([1]);
    const events: AlgorithmEvent[] = [
      { id: "done", sequence: 0, type: "EXECUTION_COMPLETED", result: [1] },
    ];
    const finalSnapshot = arraySnapshotReducer(initial, events[0] as AlgorithmEvent);
    expect(() => validateTrace(initial, events, finalSnapshot, arraySnapshotReducer)).not.toThrow();
  });

  it("rejects duplicate event ids", () => {
    expect(() =>
      validateEventSequence([
        { id: "same", sequence: 0, type: "PHASE_CHANGED", phase: "a" },
        { id: "same", sequence: 1, type: "PHASE_CHANGED", phase: "b" },
      ]),
    ).toThrow(AlgorithmDomainError);
  });

  it("rejects non-monotonic sequence values", () => {
    expect(() =>
      validateEventSequence([{ id: "late", sequence: 1, type: "PHASE_CHANGED", phase: "a" }]),
    ).toThrow(AlgorithmDomainError);
  });

  it("rejects events after completion", () => {
    expect(() =>
      validateEventSequence([
        { id: "done", sequence: 0, type: "EXECUTION_COMPLETED", result: [1] },
        { id: "late", sequence: 1, type: "PHASE_CHANGED", phase: "late" },
      ]),
    ).toThrow(AlgorithmDomainError);
  });
});
