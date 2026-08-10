import { produceSnapshots } from "@alp/algorithm-engine";
import { describe, expect, it } from "vitest";
import {
  algorithmSourceLanguages,
  createBuildHeapTrace,
  createInsertHeapTrace,
  createPeekHeapTrace,
  createRemoveRootHeapTrace,
  finalNonLeafIndex,
  generateHeapPredictionQuestions,
  getHeapIndexRelationships,
  heapFoundationsPresenter,
  heapSemanticSourceMap,
  heapSnapshotReducer,
  heapSourceBlocks,
  leftChildIndex,
  parentIndex,
  rightChildIndex,
  validateHeapState,
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
} from "../src";

describe("heap index utilities", () => {
  it("computes zero-based relationships", () => {
    expect(parentIndex(0)).toBeNull();
    expect(parentIndex(1)).toBe(0);
    expect(parentIndex(2)).toBe(0);
    expect(leftChildIndex(3)).toBe(7);
    expect(rightChildIndex(3)).toBe(8);
    expect(finalNonLeafIndex(0)).toBeNull();
    expect(finalNonLeafIndex(1)).toBeNull();
    expect(finalNonLeafIndex(7)).toBe(2);
    expect(getHeapIndexRelationships(3, 8)).toMatchObject({
      parentIndex: 1,
      leftChildIndex: 7,
      rightChildIndex: null,
    });
  });
});

describe("heap validation", () => {
  it("validates max and min heaps with duplicates, negatives, empty, and one value", () => {
    expect(validateHeapState({ values: [10, 5, 8, 4, 1, 3, 2], kind: "max" }).valid).toBe(true);
    expect(validateHeapState({ values: [10, 11, 8], kind: "max" }).violations).toEqual([
      { parentIndex: 0, childIndex: 1, parentValue: 10, childValue: 11 },
    ]);
    expect(validateHeapState({ values: [1, 4, 2, 10, 5, 8, 3], kind: "min" }).valid).toBe(true);
    expect(validateHeapState({ values: [1, 4, 0], kind: "min" }).violations).toEqual([
      { parentIndex: 0, childIndex: 2, parentValue: 1, childValue: 0 },
    ]);
    expect(validateHeapState({ values: [5, 5, 5], kind: "max" }).valid).toBe(true);
    expect(validateHeapState({ values: [-1, -4, -3], kind: "max" }).valid).toBe(true);
    expect(validateHeapState({ values: [], kind: "min" }).valid).toBe(true);
    expect(validateHeapState({ values: [1], kind: "max" }).valid).toBe(true);
  });
});

describe("heap operations and replay", () => {
  it("builds max and min heaps deterministically without mutating input", () => {
    const input = { values: [4, 10, 3, 5, 1, 8, 2], kind: "max" as const };
    const trace = createBuildHeapTrace(input);
    const again = createBuildHeapTrace(input);
    expect(input.values).toEqual([4, 10, 3, 5, 1, 8, 2]);
    expect(trace.result.values[0]).toBe(10);
    expect(validateHeapState({ values: trace.result.values, kind: "max" }).valid).toBe(true);
    expect(trace.events.map(({ id: _id, ...event }) => event)).toEqual(again.events.map(({ id: _id, ...event }) => event));
    const min = createBuildHeapTrace({ values: input.values, kind: "min" });
    expect(min.result.values[0]).toBe(1);
    expect(validateHeapState({ values: min.result.values, kind: "min" }).valid).toBe(true);
  });

  it("inserts through sift-up and removes root through sift-down", () => {
    const built = createBuildHeapTrace({ values: [4, 10, 3, 5, 1, 8, 2], kind: "max" });
    const inserted = createInsertHeapTrace({ values: built.result.values, kind: "max" }, 12);
    expect(inserted.result.values[0]).toBe(12);
    expect(inserted.finalSnapshot.counters.siftUpLevels).toBeGreaterThanOrEqual(1);
    expect(validateHeapState({ values: inserted.result.values, kind: "max" }).valid).toBe(true);

    const peek = createPeekHeapTrace({ values: inserted.result.values, kind: "max" });
    expect(peek.result.peekedValue).toBe(12);
    expect(peek.finalSnapshot.counters.arrayWrites).toBe(0);

    const removed = createRemoveRootHeapTrace({ values: inserted.result.values, kind: "max" });
    expect(removed.result.removedValue).toBe(12);
    expect(removed.result.values).toHaveLength(inserted.result.values.length - 1);
    expect(removed.finalSnapshot.counters.siftDownLevels).toBeGreaterThanOrEqual(1);
    expect(validateHeapState({ values: removed.result.values, kind: "max" }).valid).toBe(true);
  });

  it("replays immutable snapshots and tracks selected operation state", () => {
    const trace = createBuildHeapTrace({ values: [4, 10, 3, 5, 1, 8, 2], kind: "max" });
    const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, heapSnapshotReducer);
    expect(snapshots[0]?.values).toEqual(trace.initialSnapshot.values);
    expect(snapshots.at(-1)?.values).toEqual(trace.result.values);
    expect(snapshots.some((snapshot) => snapshot.selectedChildIndex !== null)).toBe(true);
    expect(snapshots.at(-1)?.operation).toBe("build");
  });

  it("handles empty and one-value removal", () => {
    expect(createRemoveRootHeapTrace({ values: [], kind: "max" }).result.removedValue).toBeNull();
    const single = createRemoveRootHeapTrace({ values: [9], kind: "max" });
    expect(single.result.removedValue).toBe(9);
    expect(single.result.values).toEqual([]);
  });
});

describe("heap presenter, source, and predictions", () => {
  it("declares one presenter and complete source mappings", () => {
    expect(heapFoundationsPresenter.sections).toContain("heap tree");
    expect(validateStableSourceLineIds(heapSourceBlocks)).toEqual([]);
    expect(
      validateSemanticSourceReferences(
        heapSourceBlocks,
        heapSemanticSourceMap,
        algorithmSourceLanguages,
        ["append-value", "calculate-parent", "choose-priority-child", "build-heap-complete", "return-result"],
      ),
    ).toEqual([]);
  });

  it("generates deterministic heap prediction questions", () => {
    const insert = createInsertHeapTrace({ values: [10, 5, 8, 4, 1, 3, 2], kind: "max" }, 12);
    const questions = generateHeapPredictionQuestions(insert);
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.every((question) => question.options.some((option) => option.id === question.correctOptionId))).toBe(true);
  });
});
