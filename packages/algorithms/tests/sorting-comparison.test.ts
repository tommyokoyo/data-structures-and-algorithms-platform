import { describe, expect, it } from "vitest";
import {
  classifySortingInput,
  createLearningProgression,
  createSortingComparisonRun,
  generateSortingComparisonQuestions,
  requireSortingComparisonAdapter,
  resolveSortingComparisonInsights,
  sortingComparisonAdapters,
  sortingComparisonPresets,
  supportedSortingComparisonAlgorithmIds,
} from "../src";

const defaultInput = { values: [8, 3, 5, 4, 7, 6, 1, 2] };

describe("sorting comparison runtime", () => {
  it("runs all five algorithms on one immutable input in registry order", () => {
    const input = { values: [...defaultInput.values] };
    const run = createSortingComparisonRun(input);
    expect(input.values).toEqual(defaultInput.values);
    expect(run.algorithms.map((result) => result.algorithmId)).toEqual([...supportedSortingComparisonAlgorithmIds]);
    expect(run.algorithms.map((result) => result.trace.result)).toEqual(
      Array.from({ length: 5 }, () => [1, 2, 3, 4, 5, 6, 7, 8]),
    );
    expect(run.algorithms.every((result) => result.warnings.length === 0)).toBe(true);
  });

  it("resolves adapters clearly and reports missing adapters", () => {
    expect(sortingComparisonAdapters).toHaveLength(5);
    expect(requireSortingComparisonAdapter("bubble-sort").algorithmId).toBe("bubble-sort");
    expect(() => requireSortingComparisonAdapter("heap-sort")).toThrow(/No sorting comparison adapter/);
  });

  it("normalizes metrics with null for not-applicable operations", () => {
    const run = createSortingComparisonRun(defaultInput);
    const byId = Object.fromEntries(run.algorithms.map((result) => [result.algorithmId, result.normalizedMetrics]));
    expect(byId["bubble-sort"]).toMatchObject({ shifts: null, temporaryWrites: null, maximumRecursionDepth: null });
    expect(byId["selection-sort"]).toMatchObject({ shifts: null, temporaryWrites: null, maximumRecursionDepth: null });
    expect(byId["insertion-sort"]).toMatchObject({ swaps: null, shifts: expect.any(Number), keyPlacements: expect.any(Number) });
    expect(byId["merge-sort"]).toMatchObject({ swaps: null, temporaryWrites: expect.any(Number), maximumRecursionDepth: expect.any(Number) });
    expect(byId["quick-sort"]).toMatchObject({ shifts: null, partitions: expect.any(Number), pivotPlacements: expect.any(Number) });
  });

  it("rejects invalid selection sizes and unsupported algorithms", () => {
    expect(() => createSortingComparisonRun(defaultInput, { algorithmIds: ["bubble-sort"] })).toThrow(/at least two/);
    expect(() => createSortingComparisonRun(defaultInput, { algorithmIds: ["bubble-sort", "heap-sort"] })).toThrow(
      /Unsupported sorting comparison algorithm/,
    );
  });

  it("keeps quick sort progression after divide and conquer through the comparison lab", () => {
    expect(createLearningProgression("quick-sort").next?.id).toBe("sorting-comparison");
    expect(createLearningProgression("sorting-comparison").previous?.id).toBe("quick-sort");
    expect(createLearningProgression("sorting-comparison").next?.id).toBe("heap-foundations");
  });
});

describe("sorting comparison scenarios", () => {
  it.each([
    ["already-sorted", [1, 2, 3, 4]],
    ["reverse-sorted", [4, 3, 2, 1]],
    ["all-equal", [4, 4, 4, 4]],
    ["many-duplicates", [2, 2, 3, 2, 4, 2]],
    ["nearly-sorted", [1, 2, 4, 3, 5, 6]],
    ["general", [5, 1, 4, 2, 6, 3]],
  ])("classifies %s input", (expected, values) => {
    expect(classifySortingInput(values)).toBe(expected);
  });

  it("documents deterministic presets", () => {
    expect(sortingComparisonPresets.map((preset) => preset.id)).toEqual([
      "already-sorted",
      "nearly-sorted",
      "reverse-sorted",
      "many-duplicates",
      "all-equal",
      "balanced-quick-sort",
      "random-deterministic",
      "small-input",
      "larger-input",
    ]);
    expect(sortingComparisonPresets.every((preset) => preset.explanation.length > 0)).toBe(true);
  });
});

describe("sorting comparison insights and questions", () => {
  it("generates deterministic, tie-aware supported insights", () => {
    const run = createSortingComparisonRun({ values: [1, 2, 3, 4, 5, 6, 7, 8] });
    const insights = resolveSortingComparisonInsights(run);
    expect(insights.map((insight) => insight.id)).toEqual([...new Set(insights.map((insight) => insight.id))]);
    expect(insights.map((insight) => insight.priority)).toEqual([...insights.map((insight) => insight.priority)].sort((a, b) => a - b));
    expect(insights.some((insight) => insight.title.includes("best overall"))).toBe(false);
    expect(insights.map((insight) => insight.id)).toContain("sorted-bubble-early-exit");
    expect(insights.map((insight) => insight.id)).toContain("quick-sort-deep-recursion");
  });

  it("filters questions to selected algorithms and hides answer in option state", () => {
    const run = createSortingComparisonRun(defaultInput, {
      algorithmIds: ["selection-sort", "merge-sort", "quick-sort"],
    });
    const questions = generateSortingComparisonQuestions(run);
    const selected = new Set(run.algorithms.map((result) => result.algorithmId));
    expect(questions.length).toBeGreaterThan(0);
    for (const question of questions) {
      expect(question.options.some((option) => option.id === question.correctOptionId)).toBe(true);
      expect(question.options.every((option) => selected.has(option.id))).toBe(true);
    }
  });
});
