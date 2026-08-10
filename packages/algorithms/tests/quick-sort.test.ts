import { describe, expect, it } from "vitest";
import {
  algorithmSourceLanguages,
  createLearningProgression,
  createQuickSortExecutionTrace,
  generateQuickSortPredictionQuestions,
  getCurrentRunMetrics,
  learningNavigationGroups,
  quickSort,
  quickSortDefinition,
  quickSortSemanticSourceMap,
  quickSortSourceBlocks,
  sortingAlgorithmRegistry,
  validateAlgorithmDefinition,
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
} from "../src";

function semanticTrace(input: readonly number[]) {
  return createQuickSortExecutionTrace(input).events.map(({ id: _id, ...event }) => event);
}

describe("quick sort algorithm", () => {
  it.each([
    [[], []],
    [[1], [1]],
    [[1, 2], [1, 2]],
    [[2, 1], [1, 2]],
    [[1, 2, 3, 4], [1, 2, 3, 4]],
    [[4, 3, 2, 1], [1, 2, 3, 4]],
    [[3, 2, 3, 1], [1, 2, 3, 3]],
    [[4, 4, 4, 4], [4, 4, 4, 4]],
    [[0, -2, 5, -2], [-2, -2, 0, 5]],
    [[8, 3, 5, 4, 7, 6, 1, 2], [1, 2, 3, 4, 5, 6, 7, 8]],
  ])("sorts %j", (input, expected) => {
    expect(quickSort(input)).toEqual(expected);
  });

  it("does not mutate caller input", () => {
    const input = [8, 3, 5, 4];
    expect(quickSort(input)).toEqual([3, 4, 5, 8]);
    expect(input).toEqual([8, 3, 5, 4]);
  });

  it("emits deterministic traces and immutable sorted snapshots", () => {
    const trace = createQuickSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
    expect(trace.result).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(trace.finalSnapshot.values).toEqual(trace.result);
    expect(semanticTrace([8, 3, 5, 4])).toEqual(semanticTrace([8, 3, 5, 4]));
    expect(new Set(trace.events.map((event) => event.id)).size).toBe(trace.events.length);
    expect(trace.finalSnapshot.values).not.toBe(trace.initialSnapshot.values);
  });
});

describe("quick sort partition trace", () => {
  it("uses the final active value as the pivot and initializes boundary before the range", () => {
    const trace = createQuickSortExecutionTrace([3, 1, 2]);
    const pivot = trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "pivotIndex");
    const boundary = trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "boundaryIndex");
    expect(pivot).toMatchObject({ type: "SET_VARIABLE", value: 2 });
    expect(boundary).toMatchObject({ type: "SET_VARIABLE", value: -1 });
  });

  it("moves less-than and equal values into the lower partition and keeps greater values above it", () => {
    const trace = createQuickSortExecutionTrace([3, 2, 2, 1]);
    expect(trace.events.some((event) => event.type === "COMPARE_VALUES" && event.values[0] === 2 && event.values[1] === 2)).toBe(true);
    expect(trace.events.some((event) => event.type === "PHASE_CHANGED" && event.phase === "keeping-value-in-upper-region")).toBe(true);
    expect(trace.finalSnapshot.finalizedPivotIndices.length).toBeGreaterThan(0);
    for (const index of trace.finalSnapshot.finalizedPivotIndices) {
      expect(trace.result[index]).toBeDefined();
    }
  });

  it("returns pivot positions with left values <= pivot and right values > pivot for the first partition", () => {
    const trace = createQuickSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 5]);
    const firstFinal = trace.events.find((event) => event.type === "MARK_RANGE" && event.role === "finalized-pivot");
    expect(firstFinal?.type).toBe("MARK_RANGE");
    if (firstFinal?.type !== "MARK_RANGE") return;
    const replayedValues = trace.events
      .slice(0, firstFinal.sequence + 1)
      .reduce(quickSortDefinition.reducer, trace.initialSnapshot)
      .values;
    const pivot = replayedValues[firstFinal.start] as number;
    expect(replayedValues.slice(0, firstFinal.start).every((value) => value <= pivot)).toBe(true);
    expect(replayedValues.slice(firstFinal.start + 1).every((value) => value > pivot)).toBe(true);
  });

  it("does not count self-swaps as physical swaps but counts pivot placements", () => {
    const trace = createQuickSortExecutionTrace([1, 2, 3]);
    expect(trace.events.some((event) => event.type === "SWAP_VALUES" && event.indices[0] === event.indices[1])).toBe(true);
    expect(trace.finalSnapshot.counters.swaps).toBe(0);
    expect(trace.finalSnapshot.counters.pivotPlacements).toBe(2);
  });
});

describe("quick sort recursion, metrics, and lesson contracts", () => {
  it("tracks root frame, base cases, children, finalized pivot exclusion, and maximum depth", () => {
    const trace = createQuickSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
    expect(trace.finalSnapshot.treeNodes.some((node) => node.start === 0 && node.end === 7)).toBe(true);
    expect(trace.finalSnapshot.treeNodes.some((node) => node.status === "completed")).toBe(true);
    expect(trace.finalSnapshot.frames).toEqual([]);
    expect(trace.finalSnapshot.activeFrameId).toBeNull();
    expect(trace.finalSnapshot.counters.functionCalls).toBeGreaterThan(trace.finalSnapshot.counters.partitions);
    expect(trace.finalSnapshot.counters.maximumRecursionDepth).toBeGreaterThan(1);
  });

  it("shows balanced and worst-case depth differences", () => {
    const balanced = createQuickSortExecutionTrace([4, 2, 6, 1, 3, 5, 7]);
    const sorted = createQuickSortExecutionTrace([1, 2, 3, 4, 5, 6, 7]);
    const allEqual = createQuickSortExecutionTrace([4, 4, 4, 4, 4, 4, 4]);
    expect(sorted.finalSnapshot.counters.maximumRecursionDepth).toBeGreaterThan(balanced.finalSnapshot.counters.maximumRecursionDepth);
    expect(allEqual.finalSnapshot.counters.maximumRecursionDepth).toBeGreaterThanOrEqual(sorted.finalSnapshot.counters.maximumRecursionDepth);
  });

  it("validates definition, source blocks, and all source mappings", () => {
    expect(validateAlgorithmDefinition(quickSortDefinition)).toEqual([]);
    expect(validateStableSourceLineIds(quickSortSourceBlocks)).toEqual([]);
    expect(
      validateSemanticSourceReferences(
        quickSortSourceBlocks,
        quickSortSemanticSourceMap,
        algorithmSourceLanguages,
        [
          "copy-input",
          "enter-range",
          "check-base-case",
          "choose-pivot",
          "initialize-partition",
          "scan-value",
          "compare-to-pivot",
          "expand-lower-partition",
          "swap-into-lower-partition",
          "place-pivot",
          "partition-complete",
          "sort-left-partition",
          "sort-right-partition",
          "return-result",
        ],
      ),
    ).toEqual([]);
  });

  it("registers under sorting and updates progression after merge sort", () => {
    expect(sortingAlgorithmRegistry.requireById("quick-sort").name).toBe("Quick Sort");
    expect(learningNavigationGroups.find((group) => group.id === "sorting")?.items.map((item) => item.title)).toContain("Quick Sort");
    expect(createLearningProgression("merge-sort").next?.id).toBe("quick-sort");
    expect(createLearningProgression("quick-sort").previous?.id).toBe("merge-sort");
    expect(createLearningProgression("quick-sort").next?.id).toBe("sorting-comparison");
  });

  it("generates distributed prediction checkpoints and quick-sort metrics", () => {
    const trace = createQuickSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 5]);
    const questions = generateQuickSortPredictionQuestions(trace);
    expect(questions.map((question) => question.checkpointPosition)).toEqual([
      "beginning",
      "middle-a",
      "middle-b",
      "ending",
    ]);
    expect(questions.map((question) => question.prompt)).toEqual(
      expect.arrayContaining([
        "Which value becomes the pivot?",
        "Will the partition boundary move?",
        "Where will the pivot be placed?",
        "Is this partition pattern balanced or highly uneven?",
      ]),
    );
    expect(getCurrentRunMetrics(trace as never)).toMatchObject({
      inputSize: 8,
      partitions: trace.finalSnapshot.counters.partitions,
      pivotPlacements: trace.finalSnapshot.counters.pivotPlacements,
      finalizedPivots: trace.finalSnapshot.counters.finalizedPivots,
    });
  });
});
