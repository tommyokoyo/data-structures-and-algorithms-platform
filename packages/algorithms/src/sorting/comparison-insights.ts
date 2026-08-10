import type { SortingAlgorithmMetadata } from "./metadata";
import type { NormalizedSortingMetrics, SortingComparisonRun } from "./comparison";
import { classifySortingInput, type SortingInputShape } from "./comparison-scenarios";

export type ComparisonInsight = {
  id: string;
  title: string;
  explanation: string;
  algorithmIds: readonly string[];
  priority: number;
  category:
    | "comparisons"
    | "writes"
    | "adaptiveness"
    | "stability"
    | "recursion"
    | "complexity"
    | "input-shape";
};

export type ComparisonQuestion = {
  id: string;
  prompt: string;
  options: readonly { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
};

function metricWinners(
  run: SortingComparisonRun,
  metric: keyof NormalizedSortingMetrics,
): { ids: readonly string[]; value: number } | null {
  const candidates = run.algorithms
    .map((result) => ({ id: result.algorithmId, name: result.metadata.name, value: result.normalizedMetrics[metric] }))
    .filter((item): item is { id: string; name: string; value: number } => typeof item.value === "number");
  if (candidates.length === 0) return null;
  const minimum = Math.min(...candidates.map((item) => item.value));
  return { ids: candidates.filter((item) => item.value === minimum).map((item) => item.id), value: minimum };
}

function names(metadata: readonly SortingAlgorithmMetadata[], ids: readonly string[]): string {
  const selected = ids.map((id) => metadata.find((item) => item.id === id)?.name ?? id);
  return selected.length === 1 ? selected[0] as string : selected.slice(0, -1).join(", ") + " and " + selected.at(-1);
}

export function resolveSortingComparisonInsights(run: SortingComparisonRun): readonly ComparisonInsight[] {
  const metadata = run.algorithms.map((result) => result.metadata);
  const shape = classifySortingInput(run.input.values);
  const insights: ComparisonInsight[] = [];
  const comparisonWinners = metricWinners(run, "comparisons");
  if (comparisonWinners) {
    insights.push({
      id: "fewest-comparisons",
      title: "Fewest comparisons on this input",
      explanation: `${names(metadata, comparisonWinners.ids)} used ${comparisonWinners.value} control-flow comparisons.`,
      algorithmIds: comparisonWinners.ids,
      priority: 10,
      category: "comparisons",
    });
  }
  const writeWinners = metricWinners(run, "arrayWrites");
  if (writeWinners) {
    insights.push({
      id: "fewest-array-writes",
      title: "Fewest array writes on this input",
      explanation: `${names(metadata, writeWinners.ids)} wrote to the working array ${writeWinners.value} times.`,
      algorithmIds: writeWinners.ids,
      priority: 20,
      category: "writes",
    });
  }
  const stableIds = run.algorithms.filter((result) => result.metadata.stable).map((result) => result.algorithmId);
  if (stableIds.length > 0) {
    insights.push({
      id: "stable-selected",
      title: "Stable algorithms selected",
      explanation: `${names(metadata, stableIds)} preserve equal-item order in their standard implementations. With plain numbers, that identity is metadata-driven rather than directly visible.`,
      algorithmIds: stableIds,
      priority: 30,
      category: "stability",
    });
  }
  const adaptiveIds = run.algorithms.filter((result) => result.metadata.adaptive).map((result) => result.algorithmId);
  if (adaptiveIds.length > 0) {
    insights.push({
      id: "adaptive-selected",
      title: "Adaptive algorithms selected",
      explanation: `${names(metadata, adaptiveIds)} can improve when the input already contains useful order.`,
      algorithmIds: adaptiveIds,
      priority: 40,
      category: "adaptiveness",
    });
  }
  const guaranteed = run.algorithms
    .filter((result) => result.metadata.complexity.worst.class === "O(n log n)")
    .map((result) => result.algorithmId);
  if (guaranteed.length > 0) {
    insights.push({
      id: "worst-case-n-log-n",
      title: "Worst-case O(n log n) guarantee",
      explanation: `${names(metadata, guaranteed)} keeps O(n log n) worst-case growth among the selected algorithms.`,
      algorithmIds: guaranteed,
      priority: 50,
      category: "complexity",
    });
  }
  const quick = run.algorithms.find((result) => result.algorithmId === "quick-sort");
  if (quick?.normalizedMetrics.maximumRecursionDepth && quick.normalizedMetrics.maximumRecursionDepth >= run.input.values.length - 1) {
    insights.push({
      id: "quick-sort-deep-recursion",
      title: "Deep Quick Sort recursion",
      explanation: "The last-element pivot repeatedly created an uneven split, so this trace built a deeper recursion tree.",
      algorithmIds: ["quick-sort"],
      priority: 60,
      category: "recursion",
    });
  }
  addShapeInsight(insights, shape, run);
  return [...new Map(insights.map((insight) => [insight.id, insight])).values()].sort(
    (left, right) => left.priority - right.priority || left.id.localeCompare(right.id),
  );
}

function addShapeInsight(insights: ComparisonInsight[], shape: SortingInputShape, run: SortingComparisonRun): void {
  const selected = new Set(run.algorithms.map((result) => result.algorithmId));
  if (shape === "already-sorted" && selected.has("bubble-sort")) {
    insights.push({
      id: "sorted-bubble-early-exit",
      title: "Already sorted input",
      explanation: "Bubble Sort shows its early exit after a clean pass, while Selection Sort still scans each remaining region.",
      algorithmIds: ["bubble-sort", ...(selected.has("selection-sort") ? ["selection-sort"] : [])],
      priority: 5,
      category: "input-shape",
    });
  }
  if (shape === "reverse-sorted") {
    insights.push({
      id: "reverse-high-movement",
      title: "Reverse sorted input",
      explanation: "Adjacent-swap and shift-based algorithms do a lot of movement because many values begin on the wrong side.",
      algorithmIds: ["bubble-sort", "insertion-sort"].filter((id) => selected.has(id)),
      priority: 5,
      category: "input-shape",
    });
  }
  if (shape === "many-duplicates" || shape === "all-equal") {
    insights.push({
      id: "duplicate-policy",
      title: shape === "all-equal" ? "All equal input" : "Many duplicate values",
      explanation: "Duplicate-heavy numeric input makes stability important conceptually, but equal records need identities before stability can be observed directly.",
      algorithmIds: [...selected],
      priority: 5,
      category: "input-shape",
    });
  }
}

export function generateSortingComparisonQuestions(run: SortingComparisonRun): readonly ComparisonQuestion[] {
  const insights = resolveSortingComparisonInsights(run);
  const selected = new Set(run.algorithms.map((result) => result.algorithmId));
  const metadata = run.algorithms.map((result) => result.metadata);
  const questions: ComparisonQuestion[] = [];
  const adaptive = run.algorithms.find((result) => result.metadata.adaptive);
  if (adaptive) {
    questions.push({
      id: "adaptive-benefit",
      prompt: "Which selected algorithm is adaptive to existing order?",
      options: run.algorithms.slice(0, 4).map((result) => ({ id: result.algorithmId, label: result.metadata.name })),
      correctOptionId: adaptive.algorithmId,
      explanation: `${adaptive.metadata.name} is marked adaptive because its work can improve on ordered or nearly ordered input.`,
    });
  }
  if (selected.has("selection-sort")) {
    questions.push({
      id: "write-cost",
      prompt: "Which simple quadratic algorithm is designed to minimize swaps?",
      options: run.algorithms
        .filter((result) => ["bubble-sort", "selection-sort", "insertion-sort"].includes(result.algorithmId))
        .map((result) => ({ id: result.algorithmId, label: result.metadata.name })),
      correctOptionId: "selection-sort",
      explanation: "Selection Sort performs at most one placement swap per pass after scanning for the minimum.",
    });
  }
  const guaranteed = run.algorithms.find((result) => result.metadata.complexity.worst.class === "O(n log n)");
  if (guaranteed) {
    questions.push({
      id: "worst-case-guarantee",
      prompt: "Which selected algorithm guarantees O(n log n) worst-case time?",
      options: run.algorithms.map((result) => ({ id: result.algorithmId, label: result.metadata.name })),
      correctOptionId: guaranteed.algorithmId,
      explanation: `${guaranteed.metadata.name} keeps the theoretical worst-case profile separate from this run's operation counts.`,
    });
  }
  return questions
    .filter((question) => question.options.length >= 2)
    .filter((question) => question.options.some((option) => option.id === question.correctOptionId))
    .slice(0, insights.length > 0 ? 3 : 2)
    .map((question) => ({
      ...question,
      options: question.options.filter(
        (option, index, options) => options.findIndex((candidate) => candidate.id === option.id) === index,
      ),
      explanation: question.explanation.replaceAll("  ", " "),
    }));
}
