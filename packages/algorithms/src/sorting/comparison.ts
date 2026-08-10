import type { AlgorithmExecutionTrace } from "@alp/algorithm-engine";
import type { AlgorithmDefinition } from "../contracts/algorithm-definition";
import { bubbleSortSortingMetadata } from "../reference/bubble-sort";
import { insertionSortSortingMetadata } from "../reference/insertion-sort";
import { mergeSortSortingMetadata } from "../reference/merge-sort";
import { quickSortSortingMetadata } from "../reference/quick-sort";
import { selectionSortSortingMetadata } from "../reference/selection-sort";
import type { ComplexityClass } from "./complexity";
import { validateNumericArrayInput, type NumericArrayInput } from "./input";
import type { SortingAlgorithmMetadata } from "./metadata";
import { getCurrentRunMetrics } from "./metrics";
import { sortingAlgorithmRegistry } from "./registry";

export type NormalizedSortingMetrics = {
  inputSize: number;
  comparisons: number;
  swaps: number | null;
  shifts: number | null;
  temporaryWrites: number | null;
  arrayWrites: number;
  keyPlacements: number | null;
  pivotPlacements: number | null;
  passes: number | null;
  partitions: number | null;
  merges: number | null;
  functionCalls: number | null;
  maximumRecursionDepth: number | null;
  traceSteps: number;
  earlyExit: boolean | null;
  auxiliarySpaceClass: ComplexityClass;
};

export type ComparisonWarning = {
  code: string;
  message: string;
  algorithmId?: string;
};

export type SortingComparisonAlgorithmResult = {
  algorithmId: string;
  algorithmVersion: string;
  metadata: SortingAlgorithmMetadata;
  trace: AlgorithmExecutionTrace<unknown, unknown, unknown>;
  normalizedMetrics: NormalizedSortingMetrics;
  warnings: readonly ComparisonWarning[];
};

export type SortingComparisonRun = {
  input: NumericArrayInput;
  algorithms: readonly SortingComparisonAlgorithmResult[];
  generatedAt?: string;
};

export type SortingComparisonAdapter<TSnapshot> = {
  algorithmId: string;
  extractMetrics(trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], TSnapshot>): NormalizedSortingMetrics;
  validateResult?(trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], TSnapshot>): readonly ComparisonWarning[];
};

export const comparisonInputLimits = {
  maximumLength: 16,
  largeTraceWarningLength: 12,
} as const;

export const supportedSortingComparisonAlgorithmIds = [
  "bubble-sort",
  "selection-sort",
  "insertion-sort",
  "merge-sort",
  "quick-sort",
] as const;

export type SupportedSortingComparisonAlgorithmId = (typeof supportedSortingComparisonAlgorithmIds)[number];

const metadataByAlgorithmId: Record<SupportedSortingComparisonAlgorithmId, SortingAlgorithmMetadata> = {
  "bubble-sort": bubbleSortSortingMetadata,
  "selection-sort": selectionSortSortingMetadata,
  "insertion-sort": insertionSortSortingMetadata,
  "merge-sort": mergeSortSortingMetadata,
  "quick-sort": quickSortSortingMetadata,
};

function sortingMetadata(definition: AlgorithmDefinition<NumericArrayInput, readonly number[], unknown, unknown>): SortingAlgorithmMetadata {
  const metadata = metadataByAlgorithmId[definition.id as SupportedSortingComparisonAlgorithmId];
  if (!metadata) {
    throw new Error(`Missing sorting comparison metadata for ${definition.id}.`);
  }
  return metadata;
}

function isSortedAscending(values: readonly number[]): boolean {
  return values.every((value, index) => index === 0 || (values[index - 1] as number) <= value);
}

function multisetKey(values: readonly number[]): string {
  return [...values].sort((left, right) => left - right).join("\u0000");
}

function validateSortedResult<TSnapshot>(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], TSnapshot>,
): readonly ComparisonWarning[] {
  const warnings: ComparisonWarning[] = [];
  if (!isSortedAscending(trace.result)) {
    warnings.push({
      code: "COMPARISON_RESULT_NOT_SORTED",
      message: `${trace.algorithmId} did not produce an ascending result.`,
      algorithmId: trace.algorithmId,
    });
  }
  if (multisetKey(trace.input.values) !== multisetKey(trace.result)) {
    warnings.push({
      code: "COMPARISON_RESULT_MULTSET_CHANGED",
      message: `${trace.algorithmId} changed the input values rather than only reordering them.`,
      algorithmId: trace.algorithmId,
    });
  }
  return warnings;
}

function baseMetrics(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], unknown>,
): Pick<NormalizedSortingMetrics, "inputSize" | "comparisons" | "arrayWrites" | "traceSteps" | "auxiliarySpaceClass"> {
  const current = getCurrentRunMetrics(trace as never);
  return {
    inputSize: current.inputSize,
    comparisons: current.actualComparisons,
    arrayWrites: current.writes,
    traceSteps: current.traceSteps,
    auxiliarySpaceClass: sortingMetadata(
      sortingAlgorithmRegistry.requireById(trace.algorithmId) as AlgorithmDefinition<
        NumericArrayInput,
        readonly number[],
        unknown,
        unknown
      >,
    ).complexity.space.class,
  };
}

function simpleAdapter(algorithmId: "bubble-sort" | "selection-sort" | "insertion-sort"): SortingComparisonAdapter<unknown> {
  return {
    algorithmId,
    extractMetrics(trace) {
      const current = getCurrentRunMetrics(trace as never);
      const base = baseMetrics(trace);
      return {
        ...base,
        swaps: algorithmId === "insertion-sort" ? null : current.swaps,
        shifts: algorithmId === "insertion-sort" ? current.shifts : null,
        temporaryWrites: null,
        keyPlacements: algorithmId === "insertion-sort" ? current.keyPlacements : null,
        pivotPlacements: null,
        passes: current.passes,
        partitions: null,
        merges: null,
        functionCalls: null,
        maximumRecursionDepth: null,
        earlyExit: algorithmId === "bubble-sort" ? Boolean(current.earlyExit) : null,
      };
    },
    validateResult: validateSortedResult,
  };
}

export const sortingComparisonAdapters: readonly SortingComparisonAdapter<unknown>[] = [
  simpleAdapter("bubble-sort"),
  simpleAdapter("selection-sort"),
  simpleAdapter("insertion-sort"),
  {
    algorithmId: "merge-sort",
    extractMetrics(trace) {
      const current = getCurrentRunMetrics(trace as never);
      return {
        ...baseMetrics(trace),
        swaps: null,
        shifts: null,
        temporaryWrites: current.temporaryWrites ?? 0,
        keyPlacements: null,
        pivotPlacements: null,
        passes: null,
        partitions: null,
        merges: current.completedMerges ?? null,
        functionCalls: current.functionCalls ?? null,
        maximumRecursionDepth: current.maximumRecursionDepth ?? null,
        earlyExit: null,
      };
    },
    validateResult: validateSortedResult,
  },
  {
    algorithmId: "quick-sort",
    extractMetrics(trace) {
      const current = getCurrentRunMetrics(trace as never);
      return {
        ...baseMetrics(trace),
        swaps: current.swaps,
        shifts: null,
        temporaryWrites: null,
        keyPlacements: null,
        pivotPlacements: current.pivotPlacements ?? null,
        passes: null,
        partitions: current.partitions ?? null,
        merges: null,
        functionCalls: current.functionCalls ?? null,
        maximumRecursionDepth: current.maximumRecursionDepth ?? null,
        earlyExit: null,
      };
    },
    validateResult: validateSortedResult,
  },
];

export function requireSortingComparisonAdapter(algorithmId: string): SortingComparisonAdapter<unknown> {
  const adapter = sortingComparisonAdapters.find((candidate) => candidate.algorithmId === algorithmId);
  if (!adapter) {
    throw new Error(`No sorting comparison adapter is registered for ${algorithmId}.`);
  }
  return adapter;
}

export type SortingComparisonOptions = {
  algorithmIds?: readonly string[];
  includeGeneratedAt?: boolean;
};

export function createSortingComparisonRun(
  input: Readonly<NumericArrayInput>,
  options: SortingComparisonOptions = {},
): SortingComparisonRun {
  const validationIssues = validateNumericArrayInput(input);
  if (input.values.length > comparisonInputLimits.maximumLength) {
    throw new Error(`Use ${comparisonInputLimits.maximumLength} or fewer values for comparison.`);
  }
  if (validationIssues.length > 0) {
    throw new Error(validationIssues.map((issue) => issue.message).join(" "));
  }
  const selectedIds = options.algorithmIds ?? supportedSortingComparisonAlgorithmIds;
  if (selectedIds.length < 2) {
    throw new Error("Select at least two sorting algorithms to compare.");
  }
  const selected = new Set(selectedIds);
  const definitions = sortingAlgorithmRegistry
    .listByCategory("sorting")
    .filter((definition) => selected.has(definition.id));
  if (definitions.length !== selected.size) {
    const available = new Set(definitions.map((definition) => definition.id));
    const missing = selectedIds.filter((id) => !available.has(id));
    throw new Error(`Unsupported sorting comparison algorithm: ${missing.join(", ")}.`);
  }

  const inputCopy = { values: [...input.values] };
  const expectedMultiset = multisetKey(inputCopy.values);
  const algorithms = definitions.map((definition) => {
    const adapter = requireSortingComparisonAdapter(definition.id);
    const trace = definition.execute({ values: [...inputCopy.values] }) as AlgorithmExecutionTrace<
      NumericArrayInput,
      readonly number[],
      unknown
    >;
    if (multisetKey(trace.input.values) !== expectedMultiset) {
      throw new Error(`${definition.name} received a different input multiset.`);
    }
    const warnings = adapter.validateResult?.(trace) ?? [];
    if (warnings.length > 0) {
      throw new Error(warnings.map((warning) => warning.message).join(" "));
    }
    return {
      algorithmId: definition.id,
      algorithmVersion: definition.version,
      metadata: sortingMetadata(definition as AlgorithmDefinition<NumericArrayInput, readonly number[], unknown, unknown>),
      trace: trace as AlgorithmExecutionTrace<unknown, unknown, unknown>,
      normalizedMetrics: adapter.extractMetrics(trace),
      warnings,
    };
  });
  if (input.values.join(",") !== inputCopy.values.join(",")) {
    throw new Error("Comparison input was mutated while generating traces.");
  }
  return {
    input: inputCopy,
    algorithms,
    ...(options.includeGeneratedAt ? { generatedAt: new Date().toISOString() } : {}),
  };
}

export function getComparisonLargeTraceWarning(input: Readonly<NumericArrayInput>): string | null {
  if (input.values.length < comparisonInputLimits.largeTraceWarningLength) return null;
  return `${input.values.length} values can generate large educational traces across five algorithms. This laboratory uses operation counts, not wall-clock timing.`;
}
