import { describe, expect, it } from "vitest";
import {
  bubbleSortDefinition,
  bubbleSortLesson,
  bubbleSortSemanticSourceMap,
  bubbleSortSortingMetadata,
  bubbleSortSourceBlocks,
  createAlgorithmRegistry,
  createBubbleSortExecutionTrace,
  evaluatePredictionAnswer,
  generatePredictionCheckpoints,
  generatePredictionQuestions,
  algorithmSourceLanguages,
  getCurrentRunMetrics,
  hasLargeInputGuidance,
  maximumBubbleSortComparisons,
  presentAlgorithmEvent,
  parseNumericArrayInput,
  resolveSourceLine,
  resolveSemanticSourceLines,
  sortingAlgorithmRegistry,
  validateAlgorithmDefinition,
  validateNumericArrayInput,
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
} from "../src";

function semanticTrace(input: readonly number[]) {
  const trace = createBubbleSortExecutionTrace(input);
  return trace.events.map(({ id: _id, ...event }) => event);
}

describe("sorting domain contracts", () => {
  it("validates algorithm definitions and semantic versions", () => {
    expect(validateAlgorithmDefinition(bubbleSortDefinition)).toEqual([]);
    expect(validateAlgorithmDefinition({ ...bubbleSortDefinition, version: "1" })).toContainEqual(
      expect.objectContaining({ code: "INVALID_VERSION" }),
    );
  });

  it("validates sorting input limits and finite values", () => {
    expect(validateNumericArrayInput({ values: [1] })).toContainEqual(
      expect.objectContaining({ code: "SORTING_INPUT_TOO_SHORT" }),
    );
    expect(validateNumericArrayInput({ values: [1, Number.POSITIVE_INFINITY] })).toContainEqual(
      expect.objectContaining({ code: "SORTING_INPUT_NOT_FINITE" }),
    );
    expect(parseNumericArrayInput("8, 3, 5")).toEqual({
      ok: true,
      input: { values: [8, 3, 5] },
    });
  });

  it("keeps stable source line IDs unique", () => {
    expect(validateStableSourceLineIds(bubbleSortSourceBlocks)).toEqual([]);
  });

  it("maps semantic source steps across all source languages", () => {
    const requiredSteps = [
      "copy-input",
      "start-pass",
      "reset-swapped",
      "calculate-boundary",
      "start-inner-loop",
      "compare-adjacent",
      "swap-values",
      "record-swap",
      "mark-sorted-suffix",
      "check-early-exit",
      "return-result",
    ];
    expect(validateSemanticSourceReferences(bubbleSortSourceBlocks, bubbleSortSemanticSourceMap, algorithmSourceLanguages, requiredSteps)).toEqual([]);
    for (const language of algorithmSourceLanguages) {
      expect(bubbleSortSourceBlocks.some((block) => block.language === language)).toBe(true);
    }
    for (const step of [
      "copy-input",
      "start-pass",
      "reset-swapped",
      "calculate-boundary",
      "start-inner-loop",
      "compare-adjacent",
      "swap-values",
      "record-swap",
      "mark-sorted-suffix",
      "check-early-exit",
      "return-result",
    ]) {
      for (const language of algorithmSourceLanguages) {
        const block = bubbleSortSourceBlocks.find((candidate) => candidate.language === language);
        expect(block).toBeDefined();
        expect(resolveSemanticSourceLines(step, block?.id ?? "", bubbleSortSourceBlocks, bubbleSortSemanticSourceMap).length).toBeGreaterThan(0);
      }
    }
  });

  it("reports invalid semantic source references", () => {
    expect(
      validateSemanticSourceReferences(bubbleSortSourceBlocks, [
        {
          semanticStepId: "bad",
          fallbackLabel: "Bad",
          references: [{ blockId: "bubble-sort-pseudocode", lineIds: ["missing"] }],
        },
      ]),
    ).toContain("unknown line: bubble-sort-pseudocode:missing");
  });

  it("provides structured complexity metadata", () => {
    expect(bubbleSortSortingMetadata.complexity.best.class).toBe("O(n)");
    expect(bubbleSortSortingMetadata.complexity.worst.class).toBe("O(n^2)");
  });
});

describe("bubble sort definition", () => {
  it.each([
    [[7, 3, 5, 1], [1, 3, 5, 7]],
    [[4, 3, 2, 1], [1, 2, 3, 4]],
    [[1, 2, 3, 4], [1, 2, 3, 4]],
    [[3, 2, 3, 1], [1, 2, 3, 3]],
    [[0, -2, 5, -2], [-2, -2, 0, 5]],
  ])("sorts %j", (input, expected) => {
    expect(createBubbleSortExecutionTrace(input).result).toEqual(expected);
  });

  it("does not mutate caller input", () => {
    const input = [7, 3, 5, 1];
    createBubbleSortExecutionTrace(input);
    expect(input).toEqual([7, 3, 5, 1]);
  });

  it("exits early for already sorted input", () => {
    const trace = createBubbleSortExecutionTrace([1, 2, 3, 4]);
    expect(trace.events.some((event) => event.type === "PHASE_CHANGED" && event.phase === "early-exit")).toBe(
      true,
    );
    expect(trace.finalSnapshot.operationCounters.comparisons).toBe(3);
  });

  it("marks finalized suffixes and derives operation counters", () => {
    const trace = createBubbleSortExecutionTrace([2, 1]);
    expect(trace.events.some((event) => event.type === "MARK_RANGE")).toBe(true);
    expect(trace.finalSnapshot.operationCounters.comparisons).toBe(1);
    expect(trace.finalSnapshot.operationCounters.swaps).toBe(1);
  });

  it("emits source mappings and deterministic semantic traces", () => {
    const trace = createBubbleSortExecutionTrace([3, 1, 2]);
    expect(trace.events.every((event) => event.source?.blockId && event.source.lineId && event.source.semanticStepId)).toBe(true);
    expect(semanticTrace([3, 1, 2])).toEqual(semanticTrace([3, 1, 2]));
  });

  it("places completion as the final unique sequenced event", () => {
    const trace = createBubbleSortExecutionTrace([2, 1]);
    expect(trace.events.at(-1)?.type).toBe("EXECUTION_COMPLETED");
    expect(new Set(trace.events.map((event) => event.id)).size).toBe(trace.events.length);
    expect(trace.events.map((event) => event.sequence)).toEqual(trace.events.map((_, index) => index));
  });
});

describe("lesson and registry", () => {
  it("resolves the lesson algorithm ID", () => {
    expect(sortingAlgorithmRegistry.requireById(bubbleSortLesson.algorithmId).id).toBe("bubble-sort");
  });

  it("keeps prediction IDs unique and answer IDs valid", () => {
    expect(new Set(bubbleSortLesson.predictions.map((prediction) => prediction.id)).size).toBe(
      bubbleSortLesson.predictions.length,
    );
    for (const prediction of bubbleSortLesson.predictions) {
      expect(prediction.options.some((option) => option.id === prediction.correctOptionId)).toBe(true);
    }
  });

  it("keeps required learning layers and matching complexity", () => {
    expect(bubbleSortLesson.intuition.body.length).toBeGreaterThan(0);
    expect(bubbleSortLesson.mechanics.body.length).toBeGreaterThan(0);
    expect(bubbleSortLesson.interviewReasoning.body.length).toBeGreaterThan(0);
    expect(bubbleSortLesson.complexity.worst.class).toBe(bubbleSortSortingMetadata.complexity.worst.class);
  });

  it("supports lookup, category listing, versions, unknown IDs, and duplicate rejection", () => {
    expect(sortingAlgorithmRegistry.getById("bubble-sort")?.id).toBe("bubble-sort");
    expect(sortingAlgorithmRegistry.listByCategory("sorting").map((algorithm) => algorithm.id)).toEqual(
      expect.arrayContaining(["bubble-sort", "selection-sort"]),
    );
    expect(sortingAlgorithmRegistry.getVersion("bubble-sort")).toBe("1.1.0");
    expect(sortingAlgorithmRegistry.getById("unknown")).toBeUndefined();
    expect(() => createAlgorithmRegistry([bubbleSortDefinition, bubbleSortDefinition])).toThrow();
  });
});

describe("V1.2 learner presentation and metrics", () => {
  it("maps supported event types to learner-facing labels", () => {
    const trace = createBubbleSortExecutionTrace([2, 1]);
    for (const event of trace.events) {
      const presentation = presentAlgorithmEvent(
        event,
        trace.finalSnapshot,
        trace,
        bubbleSortSourceBlocks,
      );
      expect(presentation.title).not.toContain(event.type);
      expect(presentation.actionLabel).not.toContain("_");
    }
  });

  it("contextualizes swapped variable updates", () => {
    const trace = createBubbleSortExecutionTrace([2, 1]);
    const swappedEvent = trace.events.find(
      (event) => event.type === "SET_VARIABLE" && event.name === "swapped" && event.value === true,
    );
    expect(swappedEvent).toBeDefined();
    const presentation = presentAlgorithmEvent(
      swappedEvent ?? null,
      trace.finalSnapshot,
      trace,
      bubbleSortSourceBlocks,
    );
    expect(presentation.title).toBe("A swap occurred in this pass");
  });

  it("resolves source IDs to friendly source content", () => {
    const trace = createBubbleSortExecutionTrace([2, 1]);
    const comparison = trace.events.find((event) => event.type === "COMPARE_VALUES") ?? null;
    const source = resolveSourceLine(comparison, bubbleSortSourceBlocks);
    expect(source?.code).toBe("compare the left and right values");
    expect(source?.explanation).toContain("neighbors");
  });

  it("calculates maximum comparisons and current-run metrics", () => {
    expect(maximumBubbleSortComparisons(10)).toBe(45);
    expect(maximumBubbleSortComparisons(20)).toBe(190);
    const sortedTrace = createBubbleSortExecutionTrace([1, 2, 3, 4]);
    const reverseTrace = createBubbleSortExecutionTrace([4, 3, 2, 1]);
    expect(getCurrentRunMetrics(sortedTrace)).toMatchObject({
      inputSize: 4,
      maximumComparisons: 6,
      actualComparisons: 3,
      earlyExit: true,
    });
    expect(getCurrentRunMetrics(reverseTrace)).toMatchObject({
      maximumComparisons: 6,
      actualComparisons: 6,
      earlyExit: false,
    });
    expect(getCurrentRunMetrics(reverseTrace).traceSteps).toBeGreaterThan(
      getCurrentRunMetrics(reverseTrace).actualComparisons,
    );
    expect(hasLargeInputGuidance(12)).toBe(true);
  });
});

describe("V1.2 prediction runtime", () => {
  it("derives four distributed stable checkpoints from a rich trace", () => {
    const trace = createBubbleSortExecutionTrace([8, 3, 5, 4]);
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
      expect.arrayContaining(["NEXT_COMPARISON", "SWAP_DECISION", "FINALIZED_VALUE", "EARLY_EXIT"]),
    );
    expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
    expect(new Set(questions.map((question) => question.triggerSequence)).size).toBe(questions.length);
    expect(questions[0]?.triggerSequence ?? Number.POSITIVE_INFINITY).toBeLessThan(trace.events.length * 0.2);
    expect(questions.at(-1)?.triggerSequence ?? 0).toBeLessThan(trace.events.length - 1);
    for (const question of questions) {
      expect(new Set(question.options.map((option) => option.id)).size).toBe(question.options.length);
      expect(question.options.some((option) => option.id === question.correctOptionId)).toBe(true);
    }
  });

  it("identifies next pair, swap decision, finalized value, and answer evaluation", () => {
    const trace = createBubbleSortExecutionTrace([8, 3, 5, 4]);
    const questions = generatePredictionQuestions(trace);
    expect(questions[0]?.correctOptionId).toBe("pair-0-1");
    expect(questions[1]?.correctOptionId).toBe("yes");
    expect(questions[2]?.options.find((option) => option.id === questions[2]?.correctOptionId)?.label).toBe("5");
    expect(evaluatePredictionAnswer(questions[1]!, "yes").correct).toBe(true);
    expect(evaluatePredictionAnswer(questions[1]!, "no").message).toContain("Not quite");
  });

  it("supports custom arrays, duplicates, negatives, and early-exit questions", () => {
    const trace = createBubbleSortExecutionTrace([-1, -1, 2]);
    const questions = generatePredictionQuestions(trace);
    expect(questions.some((question) => question.type === "EARLY_EXIT")).toBe(true);
    expect(questions[0]?.options.some((option) => option.label === "-1 and -1")).toBe(true);
  });

  it("degrades deterministically for short traces without duplicate checkpoints", () => {
    const trace = createBubbleSortExecutionTrace([2, 1]);
    const questions = generatePredictionQuestions(trace);
    expect(questions.length).toBeLessThanOrEqual(4);
    expect(new Set(questions.map((question) => question.triggerSequence)).size).toBe(questions.length);
    expect(generatePredictionQuestions(trace)).toEqual(questions);
  });
});
