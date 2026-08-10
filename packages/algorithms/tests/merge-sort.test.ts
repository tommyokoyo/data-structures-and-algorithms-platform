import { describe, expect, it } from "vitest";
import {
  algorithmSourceLanguages,
  createMergeSortExecutionTrace,
  generateMergeSortPredictionQuestions,
  getCurrentRunMetrics,
  mergeSort,
  mergeSortDefinition,
  mergeSortSemanticSourceMap,
  mergeSortSourceBlocks,
  sortingAlgorithmRegistry,
  validateAlgorithmDefinition,
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
} from "../src";

function semanticTrace(input: readonly number[]) {
  return createMergeSortExecutionTrace(input).events.map(({ id: _id, ...event }) => event);
}

describe("merge sort algorithm", () => {
  it.each([
    [[], []],
    [[1], [1]],
    [[2, 1], [1, 2]],
    [[1, 2, 3, 4], [1, 2, 3, 4]],
    [[4, 3, 2, 1], [1, 2, 3, 4]],
    [[3, 2, 3, 1], [1, 2, 3, 3]],
    [[0, -2, 5, -2], [-2, -2, 0, 5]],
    [[8, 3, 5, 4, 7, 6, 1, 2], [1, 2, 3, 4, 5, 6, 7, 8]],
  ])("sorts %j", (input, expected) => {
    expect(mergeSort(input)).toEqual(expected);
  });

  it("does not mutate caller input", () => {
    const input = [8, 3, 5, 4];
    expect(mergeSort(input)).toEqual([3, 4, 5, 8]);
    expect(input).toEqual([8, 3, 5, 4]);
  });

  it("emits deterministic recursive traces and sorted snapshots", () => {
    const trace = createMergeSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
    expect(trace.result).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(trace.finalSnapshot.values).toEqual(trace.result);
    expect(semanticTrace([8, 3, 5, 4])).toEqual(semanticTrace([8, 3, 5, 4]));
    expect(new Set(trace.events.map((event) => event.id)).size).toBe(trace.events.length);
  });

  it("tracks recursion tree, stack, ranges, and maximum depth", () => {
    const trace = createMergeSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
    expect(trace.finalSnapshot.treeNodes.some((node) => node.start === 0 && node.end === 7)).toBe(true);
    expect(trace.finalSnapshot.treeNodes.some((node) => node.start === 0 && node.end === 0)).toBe(true);
    expect(trace.finalSnapshot.frames).toEqual([]);
    expect(trace.finalSnapshot.activeFrameId).toBeNull();
    expect(trace.finalSnapshot.counters.functionCalls).toBe(15);
    expect(trace.finalSnapshot.counters.maximumRecursionDepth).toBe(4);
  });

  it("tracks merge pointers, temporary writes, array writes, and completed merges", () => {
    const trace = createMergeSortExecutionTrace([2, 1, 4, 3]);
    expect(trace.events.some((event) => event.type === "COMPARE_VALUES")).toBe(true);
    expect(trace.events.some((event) => event.type === "COPY_VALUE" && event.to.collection === "buffer")).toBe(true);
    expect(trace.events.some((event) => event.type === "COPY_VALUE" && event.to.collection === "values")).toBe(true);
    expect(trace.finalSnapshot.counters.rangeSplits).toBe(3);
    expect(trace.finalSnapshot.counters.completedMerges).toBe(3);
    expect(trace.finalSnapshot.counters.temporaryWrites).toBe(8);
    expect(trace.finalSnapshot.counters.arrayWrites).toBe(8);
  });

  it("preserves stability by choosing the left value on equality", () => {
    const trace = createMergeSortExecutionTrace([2, 2]);
    const comparison = trace.events.find((event) => event.type === "COMPARE_VALUES");
    const copy = trace.events.find((event) => event.type === "COPY_VALUE" && event.to.collection === "buffer");
    expect(comparison?.type).toBe("COMPARE_VALUES");
    expect(copy?.type).toBe("COPY_VALUE");
    if (copy?.type === "COPY_VALUE") {
      expect(copy.from.index).toBe(0);
    }
  });
});

describe("merge sort lesson contracts", () => {
  it("validates definition, source blocks, and semantic mappings", () => {
    expect(validateAlgorithmDefinition(mergeSortDefinition)).toEqual([]);
    expect(validateStableSourceLineIds(mergeSortSourceBlocks)).toEqual([]);
    expect(
      validateSemanticSourceReferences(
        mergeSortSourceBlocks,
        mergeSortSemanticSourceMap,
        algorithmSourceLanguages,
        [
          "copy-input",
          "create-buffer",
          "enter-range",
          "check-base-case",
          "calculate-middle",
          "call-left-half",
          "call-right-half",
          "initialize-merge-pointers",
          "compare-left-and-right",
          "copy-left-value",
          "copy-right-value",
          "drain-left-remainder",
          "drain-right-remainder",
          "write-merged-range",
          "return-range",
          "return-result",
        ],
      ),
    ).toEqual([]);
  });

  it("registers under sorting with divide-and-conquer metadata", () => {
    expect(sortingAlgorithmRegistry.requireById("merge-sort").name).toBe("Merge Sort");
    expect(mergeSortDefinition.metadata.complexity.worst.class).toBe("O(n log n)");
  });

  it("generates distributed prediction checkpoints", () => {
    const trace = createMergeSortExecutionTrace([8, 3, 5, 4, 7, 6, 1, 2]);
    const questions = generateMergeSortPredictionQuestions(trace);
    expect(questions.map((question) => question.checkpointPosition)).toEqual([
      "beginning",
      "middle-a",
      "middle-b",
      "ending",
    ]);
    expect(questions.map((question) => question.prompt)).toEqual(
      expect.arrayContaining([
        "Where will this range be divided?",
        "Will this range split again?",
        "Which value will be copied into the output next?",
        "Which two sorted ranges are combined in the final step?",
      ]),
    );
  });

  it("reports merge-specific run metrics", () => {
    const trace = createMergeSortExecutionTrace([8, 3, 5, 4]);
    expect(getCurrentRunMetrics(trace as never)).toMatchObject({
      inputSize: 4,
      swaps: 0,
      functionCalls: 7,
      rangeSplits: 3,
      completedMerges: 3,
      maximumRecursionDepth: 3,
    });
  });
});
