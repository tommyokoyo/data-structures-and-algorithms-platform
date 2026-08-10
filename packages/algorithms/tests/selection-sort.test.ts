import {
  arraySnapshotReducer,
  produceSnapshots,
  replayTo,
} from "@alp/algorithm-engine";
import { describe, expect, it } from "vitest";
import {
  algorithmSourceLanguages,
  createSelectionSortExecutionTrace,
  generatePredictionCheckpoints,
  generatePredictionQuestions,
  getCurrentRunMetrics,
  presentAlgorithmEvent,
  resolveSemanticSourceLines,
  selectionSortDefinition,
  selectionSortLesson,
  selectionSortSemanticSourceMap,
  selectionSortSemanticSteps,
  selectionSortSortingMetadata,
  selectionSortSourceBlocks,
  sortingAlgorithmRegistry,
  validateAlgorithmDefinition,
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
} from "../src";

function semanticTrace(input: readonly number[]) {
  const trace = createSelectionSortExecutionTrace(input);
  return trace.events.map(({ id: _id, ...event }) => event);
}

describe("selection sort definition", () => {
  it.each([
    [[], []],
    [[1], [1]],
    [[1, 2, 3, 4], [1, 2, 3, 4]],
    [[4, 3, 2, 1], [1, 2, 3, 4]],
    [[3, 2, 3, 1], [1, 2, 3, 3]],
    [[0, -2, 5, -2], [-2, -2, 0, 5]],
    [[8, 3, 5, 4, 7, 6, 1, 2], [1, 2, 3, 4, 5, 6, 7, 8]],
  ])("sorts %j", (input, expected) => {
    expect(createSelectionSortExecutionTrace(input).result).toEqual(expected);
  });

  it("does not mutate caller input and emits deterministic trace events", () => {
    const input = [8, 3, 5, 4];
    createSelectionSortExecutionTrace(input);
    expect(input).toEqual([8, 3, 5, 4]);
    expect(semanticTrace(input)).toEqual(semanticTrace(input));
  });

  it("validates the definition and source mappings across all languages", () => {
    expect(validateAlgorithmDefinition(selectionSortDefinition)).toEqual([]);
    expect(validateStableSourceLineIds(selectionSortSourceBlocks)).toEqual([]);
    expect(
      validateSemanticSourceReferences(
        selectionSortSourceBlocks,
        selectionSortSemanticSourceMap,
        algorithmSourceLanguages,
        selectionSortSemanticSteps,
      ),
    ).toEqual([]);
    for (const step of selectionSortSemanticSteps) {
      for (const language of algorithmSourceLanguages) {
        const block = selectionSortSourceBlocks.find((candidate) => candidate.language === language);
        expect(block).toBeDefined();
        expect(resolveSemanticSourceLines(step, block?.id ?? "", selectionSortSourceBlocks, selectionSortSemanticSourceMap).length).toBeGreaterThan(0);
      }
    }
  });

  it("registers Selection Sort metadata precisely", () => {
    expect(sortingAlgorithmRegistry.requireById(selectionSortLesson.algorithmId).id).toBe("selection-sort");
    expect(selectionSortSortingMetadata.stable).toBe(false);
    expect(selectionSortSortingMetadata.inPlace).toBe(true);
    expect(selectionSortSortingMetadata.adaptive).toBe(false);
    expect(selectionSortSortingMetadata.complexity.best.class).toBe("O(n^2)");
    expect(sortingAlgorithmRegistry.listByCategory("sorting").map((algorithm) => algorithm.id)).toEqual([
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
    ]);
  });
});

describe("selection sort replay, counters, and presentation", () => {
  it("replays every event and keeps deterministic seeking", () => {
    const trace = createSelectionSortExecutionTrace([8, 3, 5, 4]);
    const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, arraySnapshotReducer);
    expect(snapshots.at(-1)).toEqual(trace.finalSnapshot);
    expect(replayTo(trace.initialSnapshot, trace.events, 8, arraySnapshotReducer)).toEqual(snapshots[8]);
    expect(trace.finalSnapshot.values).toEqual(trace.result);
    expect(snapshots[0]?.values).toEqual([8, 3, 5, 4]);
    expect(snapshots[0]).not.toBe(snapshots[1]);
  });

  it("updates minimum index and grows the sorted prefix", () => {
    const trace = createSelectionSortExecutionTrace([8, 3, 5, 4]);
    const minimumUpdates = trace.events.filter(
      (event) => event.type === "SET_VARIABLE" && event.name === "minimumIndex",
    );
    expect(minimumUpdates.map((event) => event.type === "SET_VARIABLE" ? event.value : null)).toContain(1);
    const prefixMarks = trace.events.filter(
      (event) => event.type === "MARK_RANGE" && event.label === "finalized prefix",
    );
    expect(prefixMarks.map((event) => event.type === "MARK_RANGE" ? event.end : null)).toEqual([0, 1, 2, 3]);
  });

  it("derives comparison, swap, write, pass, and trace-step metrics", () => {
    const sortedTrace = createSelectionSortExecutionTrace([1, 2, 3, 4]);
    const reverseTrace = createSelectionSortExecutionTrace([4, 3, 2, 1]);
    expect(getCurrentRunMetrics(sortedTrace)).toMatchObject({
      inputSize: 4,
      maximumComparisons: 6,
      actualComparisons: 6,
      swaps: 0,
      writes: 0,
      passes: 3,
    });
    expect(getCurrentRunMetrics(reverseTrace)).toMatchObject({
      maximumComparisons: 6,
      actualComparisons: 6,
      swaps: 2,
      writes: 4,
      passes: 3,
    });
    expect(getCurrentRunMetrics(reverseTrace).traceSteps).toBeGreaterThan(6);
  });

  it("presents minimum updates, no-swap checks, placement swaps, and friendly phases", () => {
    const trace = createSelectionSortExecutionTrace([8, 3, 5, 4]);
    const update = trace.events.find((event) => event.type === "PHASE_CHANGED" && event.phase === "updating-minimum") ?? null;
    const noSwapTrace = createSelectionSortExecutionTrace([1, 2, 3]);
    const noSwap = noSwapTrace.events.find(
      (event) => event.type === "PHASE_CHANGED" && event.education?.concept === "no-op placement",
    ) ?? null;
    const swap = trace.events.find((event) => event.type === "SWAP_VALUES") ?? null;
    expect(presentAlgorithmEvent(update, trace.finalSnapshot, trace, selectionSortSourceBlocks).title).toBe("Remembering a new minimum");
    expect(presentAlgorithmEvent(noSwap, noSwapTrace.finalSnapshot, noSwapTrace, selectionSortSourceBlocks).title).toBe("The minimum is already in position");
    expect(presentAlgorithmEvent(swap, trace.finalSnapshot, trace, selectionSortSourceBlocks).title).toBe("Placing the smallest value");
    expect(presentAlgorithmEvent(update, trace.finalSnapshot, trace, selectionSortSourceBlocks).actionLabel).not.toContain("_");
  });
});

describe("selection sort guided predictions", () => {
  it("derives distributed Selection Sort checkpoints with varied categories", () => {
    const trace = createSelectionSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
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
      expect.arrayContaining(["INITIAL_MINIMUM", "MINIMUM_UPDATE", "PASS_PLACEMENT", "SWAP_DECISION"]),
    );
    expect(new Set(questions.map((question) => question.triggerSequence)).size).toBe(questions.length);
    expect(questions.at(-1)?.triggerSequence ?? 0).toBeLessThan(trace.events.length - 1);
  });

  it("supports duplicates, negatives, and short traces deterministically", () => {
    const trace = createSelectionSortExecutionTrace([-1, -1, 2]);
    const questions = generatePredictionQuestions(trace);
    expect(questions.length).toBeLessThanOrEqual(4);
    expect(questions.some((question) => question.options.some((option) => option.label === "-1"))).toBe(true);
    expect(generatePredictionQuestions(trace)).toEqual(questions);
  });
});
