import type { AlgorithmEvent, AlgorithmExecutionTrace, ArrayAlgorithmSnapshot } from "@alp/algorithm-engine";
import type { NumericArrayInput } from "./input";

export type CurrentRunMetrics = {
  inputSize: number;
  maximumComparisons: number;
  actualComparisons: number;
  swaps: number;
  shifts: number;
  keyPlacements: number;
  writes: number;
  passes: number;
  earlyExit?: boolean;
  functionCalls?: number;
  rangeSplits?: number;
  partitions?: number;
  pivotSelections?: number;
  pivotPlacements?: number;
  finalizedPivots?: number;
  temporaryWrites?: number;
  completedMerges?: number;
  maximumRecursionDepth?: number;
  traceSteps: number;
};

export const largeInputGuidanceThreshold = 12;

export function maximumBubbleSortComparisons(inputSize: number): number {
  return inputSize <= 1 ? 0 : (inputSize * (inputSize - 1)) / 2;
}

export function maximumSelectionSortComparisons(inputSize: number): number {
  return inputSize <= 1 ? 0 : (inputSize * (inputSize - 1)) / 2;
}

export function maximumInsertionSortComparisons(inputSize: number): number {
  return inputSize <= 1 ? 0 : (inputSize * (inputSize - 1)) / 2;
}

export function maximumSortingComparisons(algorithmId: string, inputSize: number): number {
  switch (algorithmId) {
    case "quick-sort":
      return inputSize <= 1 ? 0 : (inputSize * (inputSize - 1)) / 2;
    case "merge-sort":
      return inputSize <= 1 ? 0 : Math.ceil(inputSize * Math.ceil(Math.log2(inputSize)));
    case "insertion-sort":
      return maximumInsertionSortComparisons(inputSize);
    case "selection-sort":
      return maximumSelectionSortComparisons(inputSize);
    case "bubble-sort":
    default:
      return maximumBubbleSortComparisons(inputSize);
  }
}

export function hasLargeInputGuidance(inputSize: number): boolean {
  return inputSize >= largeInputGuidanceThreshold;
}

export function getCurrentRunMetrics(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
): CurrentRunMetrics {
  if (trace.algorithmId === "merge-sort") {
    const snapshot = trace.finalSnapshot as unknown as {
      counters?: {
        functionCalls: number;
        rangeSplits: number;
        mergeComparisons: number;
        temporaryWrites: number;
        arrayWrites: number;
        completedMerges: number;
        maximumRecursionDepth: number;
        traceSteps: number;
      };
    };
    const counters = snapshot.counters;
    return {
      inputSize: trace.input.values.length,
      maximumComparisons: maximumSortingComparisons(trace.algorithmId, trace.input.values.length),
      actualComparisons: counters?.mergeComparisons ?? 0,
      swaps: 0,
      shifts: 0,
      keyPlacements: 0,
      writes: counters?.arrayWrites ?? 0,
      passes: counters?.completedMerges ?? 0,
      functionCalls: counters?.functionCalls ?? 0,
      rangeSplits: counters?.rangeSplits ?? 0,
      temporaryWrites: counters?.temporaryWrites ?? 0,
      completedMerges: counters?.completedMerges ?? 0,
      maximumRecursionDepth: counters?.maximumRecursionDepth ?? 0,
      traceSteps: counters?.traceSteps ?? trace.events.length,
    };
  }
  if (trace.algorithmId === "quick-sort") {
    const snapshot = trace.finalSnapshot as unknown as {
      counters?: {
        functionCalls: number;
        partitions: number;
        pivotSelections: number;
        pivotComparisons: number;
        swaps: number;
        pivotPlacements: number;
        finalizedPivots: number;
        maximumRecursionDepth: number;
        traceSteps: number;
      };
    };
    const counters = snapshot.counters;
    return {
      inputSize: trace.input.values.length,
      maximumComparisons: maximumSortingComparisons(trace.algorithmId, trace.input.values.length),
      actualComparisons: counters?.pivotComparisons ?? 0,
      swaps: counters?.swaps ?? 0,
      shifts: 0,
      keyPlacements: 0,
      writes: (counters?.swaps ?? 0) * 2,
      passes: counters?.partitions ?? 0,
      functionCalls: counters?.functionCalls ?? 0,
      partitions: counters?.partitions ?? 0,
      pivotSelections: counters?.pivotSelections ?? 0,
      pivotPlacements: counters?.pivotPlacements ?? 0,
      finalizedPivots: counters?.finalizedPivots ?? 0,
      maximumRecursionDepth: counters?.maximumRecursionDepth ?? 0,
      traceSteps: counters?.traceSteps ?? trace.events.length,
    };
  }
  const sortedRegionLabel =
    trace.algorithmId === "bubble-sort"
      ? "finalized suffix"
      : trace.algorithmId === "selection-sort"
        ? "finalized prefix"
        : "sorted prefix";
  const finalizedPasses = trace.events.filter(
    (event): event is AlgorithmEvent & { type: "MARK_RANGE" } =>
      event.type === "MARK_RANGE" && event.label === sortedRegionLabel,
  ).length;
  const finalWholeArrayMark = trace.algorithmId === "selection-sort" && trace.input.values.length > 0 ? 1 : 0;
  const initialPrefixMark = trace.algorithmId === "insertion-sort" && trace.input.values.length > 0 ? 1 : 0;
  const shifts = trace.events.filter(
    (event) => event.type === "WRITE_VALUE" && event.source?.semanticStepId === "shift-value-right",
  ).length;
  const keyPlacements = trace.events.filter(
    (event) => event.type === "WRITE_VALUE" && event.source?.semanticStepId === "place-key",
  ).length;
  const metrics: CurrentRunMetrics = {
    inputSize: trace.input.values.length,
    maximumComparisons: maximumSortingComparisons(trace.algorithmId, trace.input.values.length),
    actualComparisons: trace.finalSnapshot.operationCounters.comparisons,
    swaps: trace.finalSnapshot.operationCounters.swaps,
    shifts,
    keyPlacements,
    writes: trace.finalSnapshot.operationCounters.writes,
    passes: Math.max(0, finalizedPasses - finalWholeArrayMark - initialPrefixMark),
    traceSteps: trace.events.length,
  };
  if (trace.algorithmId === "bubble-sort") {
    metrics.earlyExit = trace.events.some((event) => event.type === "PHASE_CHANGED" && event.phase === "early-exit");
  }
  return metrics;
}
