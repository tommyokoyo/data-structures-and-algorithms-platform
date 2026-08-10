import {
  arraySnapshotReducer,
  produceSnapshots,
  replayTo,
} from "@alp/algorithm-engine";
import { describe, expect, it } from "vitest";
import {
  algorithmSourceLanguages,
  createInsertionSortExecutionTrace,
  generatePredictionCheckpoints,
  generatePredictionQuestions,
  getCurrentRunMetrics,
  insertionSortDefinition,
  insertionSortLesson,
  insertionSortSemanticSourceMap,
  insertionSortSemanticSteps,
  insertionSortSortingMetadata,
  insertionSortSourceBlocks,
  presentAlgorithmEvent,
  resolveSemanticSourceLines,
  sortingAlgorithmRegistry,
  validateAlgorithmDefinition,
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
} from "../src";

function semanticTrace(input: readonly number[]) {
  const trace = createInsertionSortExecutionTrace(input);
  return trace.events.map(({ id: _id, ...event }) => event);
}

describe("insertion sort definition", () => {
  it.each([
    [[], []],
    [[1], [1]],
    [[1, 2, 3, 4], [1, 2, 3, 4]],
    [[4, 3, 2, 1], [1, 2, 3, 4]],
    [[3, 2, 3, 1], [1, 2, 3, 3]],
    [[0, -2, 5, -2], [-2, -2, 0, 5]],
    [[8, 3, 5, 4, 7, 6, 1, 2], [1, 2, 3, 4, 5, 6, 7, 8]],
  ])("sorts %j", (input, expected) => {
    expect(createInsertionSortExecutionTrace(input).result).toEqual(expected);
  });

  it("does not mutate caller input and emits deterministic trace events", () => {
    const input = [8, 3, 5, 4];
    createInsertionSortExecutionTrace(input);
    expect(input).toEqual([8, 3, 5, 4]);
    expect(semanticTrace(input)).toEqual(semanticTrace(input));
  });

  it("validates definition metadata and source mappings across all languages", () => {
    expect(validateAlgorithmDefinition(insertionSortDefinition)).toEqual([]);
    expect(validateStableSourceLineIds(insertionSortSourceBlocks)).toEqual([]);
    expect(
      validateSemanticSourceReferences(
        insertionSortSourceBlocks,
        insertionSortSemanticSourceMap,
        algorithmSourceLanguages,
        insertionSortSemanticSteps,
      ),
    ).toEqual([]);
    for (const step of insertionSortSemanticSteps) {
      for (const language of algorithmSourceLanguages) {
        const block = insertionSortSourceBlocks.find((candidate) => candidate.language === language);
        expect(block).toBeDefined();
        expect(resolveSemanticSourceLines(step, block?.id ?? "", insertionSortSourceBlocks, insertionSortSemanticSourceMap).length).toBeGreaterThan(0);
      }
    }
  });

  it("registers Insertion Sort in the sorting registry after Selection Sort", () => {
    expect(sortingAlgorithmRegistry.requireById(insertionSortLesson.algorithmId).id).toBe("insertion-sort");
    expect(sortingAlgorithmRegistry.listByCategory("sorting").map((algorithm) => algorithm.id)).toEqual([
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
    ]);
    expect(insertionSortSortingMetadata.stable).toBe(true);
    expect(insertionSortSortingMetadata.adaptive).toBe(true);
    expect(insertionSortSortingMetadata.complexity.best.class).toBe("O(n)");
  });
});

describe("insertion sort replay, counters, and presentation", () => {
  it("replays shifts, keeps the saved key available, and grows the sorted prefix", () => {
    const trace = createInsertionSortExecutionTrace([8, 3, 5, 4]);
    const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, arraySnapshotReducer);
    expect(snapshots.at(-1)).toEqual(trace.finalSnapshot);
    expect(replayTo(trace.initialSnapshot, trace.events, 8, arraySnapshotReducer)).toEqual(snapshots[8]);
    expect(trace.finalSnapshot.values).toEqual([3, 4, 5, 8]);
    expect(trace.events.some((event) => event.type === "SWAP_VALUES")).toBe(false);
    expect(trace.events.some((event) => event.type === "WRITE_VALUE" && event.source?.semanticStepId === "shift-value-right")).toBe(true);
    expect(snapshots.some((snapshot) => snapshot.variables.keyValue === 3)).toBe(true);
    expect(trace.events.filter((event) => event.type === "MARK_RANGE" && event.label === "sorted prefix").map((event) => event.type === "MARK_RANGE" ? event.end : null)).toEqual([0, 1, 2, 3]);
  });

  it("derives comparisons, shifts, writes, key placements, passes, and trace steps", () => {
    const sortedTrace = createInsertionSortExecutionTrace([1, 2, 3, 4]);
    const reverseTrace = createInsertionSortExecutionTrace([4, 3, 2, 1]);
    expect(getCurrentRunMetrics(sortedTrace)).toMatchObject({
      inputSize: 4,
      maximumComparisons: 6,
      actualComparisons: 3,
      shifts: 0,
      keyPlacements: 0,
      writes: 0,
      passes: 3,
    });
    expect(getCurrentRunMetrics(reverseTrace)).toMatchObject({
      maximumComparisons: 6,
      actualComparisons: 6,
      shifts: 6,
      keyPlacements: 3,
      writes: 9,
      passes: 3,
    });
  });

  it("presents key selection, shifts, no-shift passes, placement, and friendly phases", () => {
    const trace = createInsertionSortExecutionTrace([8, 3, 5, 4]);
    const key = trace.events.find((event) => event.type === "READ_VALUE" && event.variable === "keyValue") ?? null;
    const shift = trace.events.find((event) => event.type === "WRITE_VALUE" && event.source?.semanticStepId === "shift-value-right") ?? null;
    const place = trace.events.find((event) => event.type === "WRITE_VALUE" && event.source?.semanticStepId === "place-key") ?? null;
    const noShiftTrace = createInsertionSortExecutionTrace([1, 2, 3]);
    const noShift = noShiftTrace.events.find((event) => event.type === "PHASE_CHANGED" && event.education?.concept === "adaptive no-shift pass") ?? null;
    expect(presentAlgorithmEvent(key, trace.finalSnapshot, trace, insertionSortSourceBlocks).title).toBe("Choosing the next value");
    expect(presentAlgorithmEvent(shift, trace.finalSnapshot, trace, insertionSortSourceBlocks).title).toBe("Making room for the key");
    expect(presentAlgorithmEvent(place, trace.finalSnapshot, trace, insertionSortSourceBlocks).title).toBe("Inserting the key");
    expect(presentAlgorithmEvent(noShift, noShiftTrace.finalSnapshot, noShiftTrace, insertionSortSourceBlocks).title).toBe("The key is already in the correct position");
    expect(presentAlgorithmEvent(shift, trace.finalSnapshot, trace, insertionSortSourceBlocks).actionLabel).not.toContain("_");
  });
});

describe("insertion sort guided predictions", () => {
  it("derives four distributed Insertion Sort checkpoints with varied categories", () => {
    const trace = createInsertionSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
    const checkpoints = generatePredictionCheckpoints(trace);
    const questions = generatePredictionQuestions(trace);
    expect(checkpoints).toHaveLength(4);
    expect(checkpoints.map((checkpoint) => checkpoint.position)).toEqual([
      "beginning",
      "middle-a",
      "middle-b",
      "ending",
    ]);
    expect(questions.map((question) => question.type)).toEqual(
      expect.arrayContaining(["KEY_SELECTION", "SHIFT_DECISION", "INSERTION_POSITION", "PREFIX_STATE"]),
    );
    expect(new Set(questions.map((question) => question.triggerSequence)).size).toBe(questions.length);
  });

  it("supports sorted, reverse-sorted, duplicate, and negative inputs deterministically", () => {
    for (const input of [[1, 2, 3], [3, 2, 1], [-1, -1, 2]]) {
      const trace = createInsertionSortExecutionTrace(input);
      const questions = generatePredictionQuestions(trace);
      expect(questions.length).toBeLessThanOrEqual(4);
      expect(generatePredictionQuestions(trace)).toEqual(questions);
    }
  });
});
