import {
  arraySnapshotReducer,
  createArraySnapshot,
  type AlgorithmEvent,
  type AlgorithmExecutionTrace,
  type ArrayAlgorithmSnapshot,
  validateTrace,
} from "@alp/algorithm-engine";
import { createStableId } from "@alp/shared";
import type { AlgorithmDefinition } from "../contracts/algorithm-definition";
import type { AlgorithmLesson } from "../sorting/lesson";
import type { SortingAlgorithmMetadata } from "../sorting/metadata";
import {
  defaultSortingInput,
  validateNumericArrayInput,
  type NumericArrayInput,
} from "../sorting/input";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "../sorting/source";

type AlgorithmEventDraft = AlgorithmEvent extends infer TEvent
  ? TEvent extends AlgorithmEvent
    ? Omit<TEvent, "id" | "sequence">
    : never
  : never;

export const bubbleSortMetadata = {
  algorithmId: "bubble-sort",
  algorithmVersion: "1.1.0",
} as const;

export const bubbleSortComplexity = {
  best: {
    class: "O(n)",
    label: "linear best case",
    note: "Only true for this optimized version because it exits when a pass performs no swaps.",
  },
  average: { class: "O(n^2)", label: "quadratic average case" },
  worst: { class: "O(n^2)", label: "quadratic worst case" },
  space: { class: "O(1)", label: "constant extra space" },
} as const;

export const bubbleSortSourceBlocks: readonly AlgorithmSourceBlock[] = [
  {
    id: "bubble-sort-pseudocode",
    language: "pseudocode",
    title: "Optimized Bubble Sort Pseudocode",
    lines: [
      {
        id: "copy-input",
        lineNumber: 1,
        code: "copy the input values",
        indentation: 0,
        explanation: "Work on a separate list so the original input is preserved.",
      },
      {
        id: "start-pass",
        lineNumber: 2,
        code: "for each pass through the unsorted prefix",
        indentation: 0,
        explanation: "A pass scans the unsorted prefix from left to right.",
      },
      {
        id: "reset-swapped",
        lineNumber: 3,
        code: "swapped = false",
        indentation: 1,
        explanation: "The flag records whether the pass fixed any inversion.",
      },
      {
        id: "calculate-boundary",
        lineNumber: 4,
        code: "find the end of the unsorted prefix",
        indentation: 1,
        explanation: "The sorted suffix grows, so each pass scans a shorter prefix.",
      },
      {
        id: "start-inner-loop",
        lineNumber: 5,
        code: "for each adjacent pair before that end",
        indentation: 1,
        explanation: "The inner loop walks neighboring pairs inside the unsorted region.",
      },
      {
        id: "compare-adjacent",
        lineNumber: 6,
        code: "compare the left and right values",
        indentation: 2,
        explanation: "Bubble sort only compares neighbors.",
      },
      {
        id: "swap-values",
        lineNumber: 7,
        code: "if the left value is greater, swap them",
        indentation: 2,
        explanation: "Descending neighbors are out of order for ascending sort.",
      },
      {
        id: "record-swap",
        lineNumber: 8,
        code: "remember that this pass made a swap",
        indentation: 3,
        explanation: "A swap proves another pass may still be necessary.",
      },
      {
        id: "mark-sorted-suffix",
        lineNumber: 9,
        code: "mark the final position of this pass as sorted",
        indentation: 1,
        explanation: "The largest unsorted value has reached the boundary.",
      },
      {
        id: "check-early-exit",
        lineNumber: 10,
        code: "if no values were swapped, stop",
        indentation: 1,
        explanation: "No swaps means the remaining prefix is already sorted.",
      },
      {
        id: "return-result",
        lineNumber: 11,
        code: "return the sorted values",
        indentation: 0,
        explanation: "The algorithm returns the sorted copy.",
      },
    ],
  },
  {
    id: "bubble-sort-typescript",
    language: "typescript",
    title: "Optimized Bubble Sort TypeScript",
    lines: [
      { id: "function", lineNumber: 1, code: "export function bubbleSort(input: readonly number[]): number[] {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1, explanation: "Copy the caller's array before sorting." },
      { id: "start-pass", lineNumber: 3, code: "for (let pass = 0; pass < values.length - 1; pass += 1) {", indentation: 1 },
      { id: "reset-swapped", lineNumber: 4, code: "let swapped = false;", indentation: 2 },
      { id: "calculate-boundary", lineNumber: 5, code: "const end = values.length - pass - 1;", indentation: 2 },
      { id: "start-inner-loop", lineNumber: 6, code: "for (let index = 0; index < end; index += 1) {", indentation: 2 },
      { id: "compare-adjacent", lineNumber: 7, code: "if (values[index] > values[index + 1]) {", indentation: 3 },
      { id: "swap-values-1", lineNumber: 8, code: "[values[index], values[index + 1]] =", indentation: 4 },
      { id: "swap-values-2", lineNumber: 9, code: "[values[index + 1], values[index]];", indentation: 5 },
      { id: "record-swap", lineNumber: 10, code: "swapped = true;", indentation: 4 },
      { id: "close-if", lineNumber: 11, code: "}", indentation: 3 },
      { id: "close-inner-loop", lineNumber: 12, code: "}", indentation: 2 },
      { id: "check-early-exit", lineNumber: 13, code: "if (!swapped) {", indentation: 2 },
      { id: "break", lineNumber: 14, code: "break;", indentation: 3 },
      { id: "close-early-exit", lineNumber: 15, code: "}", indentation: 2 },
      { id: "close-outer-loop", lineNumber: 16, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 17, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 18, code: "}", indentation: 0 },
    ],
  },
  {
    id: "bubble-sort-javascript",
    language: "javascript",
    title: "Optimized Bubble Sort JavaScript",
    lines: [
      { id: "function", lineNumber: 1, code: "function bubbleSort(input) {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1, explanation: "Copy the caller's array before sorting." },
      { id: "start-pass", lineNumber: 3, code: "for (let pass = 0; pass < values.length - 1; pass += 1) {", indentation: 1 },
      { id: "reset-swapped", lineNumber: 4, code: "let swapped = false;", indentation: 2 },
      { id: "calculate-boundary", lineNumber: 5, code: "const end = values.length - pass - 1;", indentation: 2 },
      { id: "start-inner-loop", lineNumber: 6, code: "for (let index = 0; index < end; index += 1) {", indentation: 2 },
      { id: "compare-adjacent", lineNumber: 7, code: "if (values[index] > values[index + 1]) {", indentation: 3 },
      { id: "swap-values-1", lineNumber: 8, code: "[values[index], values[index + 1]] =", indentation: 4 },
      { id: "swap-values-2", lineNumber: 9, code: "[values[index + 1], values[index]];", indentation: 5 },
      { id: "record-swap", lineNumber: 10, code: "swapped = true;", indentation: 4 },
      { id: "close-if", lineNumber: 11, code: "}", indentation: 3 },
      { id: "close-inner-loop", lineNumber: 12, code: "}", indentation: 2 },
      { id: "check-early-exit", lineNumber: 13, code: "if (!swapped) {", indentation: 2 },
      { id: "break", lineNumber: 14, code: "break;", indentation: 3 },
      { id: "close-early-exit", lineNumber: 15, code: "}", indentation: 2 },
      { id: "close-outer-loop", lineNumber: 16, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 17, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 18, code: "}", indentation: 0 },
    ],
  },
  {
    id: "bubble-sort-python",
    language: "python",
    title: "Optimized Bubble Sort Python",
    lines: [
      { id: "function", lineNumber: 1, code: "def bubble_sort(input_values):", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "values = list(input_values)", indentation: 1, explanation: "Copy the caller's iterable before sorting." },
      { id: "start-pass", lineNumber: 3, code: "for pass_index in range(len(values) - 1):", indentation: 1 },
      { id: "reset-swapped", lineNumber: 4, code: "swapped = False", indentation: 2 },
      { id: "calculate-boundary", lineNumber: 5, code: "end = len(values) - pass_index - 1", indentation: 2 },
      { id: "start-inner-loop", lineNumber: 6, code: "for index in range(end):", indentation: 2 },
      { id: "compare-adjacent", lineNumber: 7, code: "if values[index] > values[index + 1]:", indentation: 3 },
      { id: "swap-values-1", lineNumber: 8, code: "values[index], values[index + 1] = (", indentation: 4 },
      { id: "swap-values-2", lineNumber: 9, code: "values[index + 1],", indentation: 5 },
      { id: "swap-values-3", lineNumber: 10, code: "values[index],", indentation: 5 },
      { id: "swap-values-4", lineNumber: 11, code: ")", indentation: 4 },
      { id: "record-swap", lineNumber: 12, code: "swapped = True", indentation: 4 },
      { id: "check-early-exit", lineNumber: 13, code: "if not swapped:", indentation: 2 },
      { id: "break", lineNumber: 14, code: "break", indentation: 3 },
      { id: "return-result", lineNumber: 15, code: "return values", indentation: 1 },
    ],
  },
  {
    id: "bubble-sort-java",
    language: "java",
    title: "Optimized Bubble Sort Java",
    lines: [
      { id: "function", lineNumber: 1, code: "public static int[] bubbleSort(int[] input) {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "int[] values = input.clone();", indentation: 1, explanation: "Copy the caller's array before sorting." },
      { id: "start-pass", lineNumber: 3, code: "for (int pass = 0; pass < values.length - 1; pass++) {", indentation: 1 },
      { id: "reset-swapped", lineNumber: 4, code: "boolean swapped = false;", indentation: 2 },
      { id: "calculate-boundary", lineNumber: 5, code: "int end = values.length - pass - 1;", indentation: 2 },
      { id: "start-inner-loop", lineNumber: 6, code: "for (int index = 0; index < end; index++) {", indentation: 2 },
      { id: "compare-adjacent", lineNumber: 7, code: "if (values[index] > values[index + 1]) {", indentation: 3 },
      { id: "swap-values-1", lineNumber: 8, code: "int temporary = values[index];", indentation: 4 },
      { id: "swap-values-2", lineNumber: 9, code: "values[index] = values[index + 1];", indentation: 4 },
      { id: "swap-values-3", lineNumber: 10, code: "values[index + 1] = temporary;", indentation: 4 },
      { id: "record-swap", lineNumber: 11, code: "swapped = true;", indentation: 4 },
      { id: "close-if", lineNumber: 12, code: "}", indentation: 3 },
      { id: "close-inner-loop", lineNumber: 13, code: "}", indentation: 2 },
      { id: "check-early-exit", lineNumber: 14, code: "if (!swapped) {", indentation: 2 },
      { id: "break", lineNumber: 15, code: "break;", indentation: 3 },
      { id: "close-early-exit", lineNumber: 16, code: "}", indentation: 2 },
      { id: "close-outer-loop", lineNumber: 17, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 18, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 19, code: "}", indentation: 0 },
    ],
  },
];

export const bubbleSortSemanticSourceMap: readonly SemanticSourceReference[] = [
  {
    semanticStepId: "copy-input",
    fallbackLabel: "Copy input",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["copy-input"] },
      { blockId: "bubble-sort-typescript", lineIds: ["copy-input"] },
      { blockId: "bubble-sort-javascript", lineIds: ["copy-input"] },
      { blockId: "bubble-sort-python", lineIds: ["copy-input"] },
      { blockId: "bubble-sort-java", lineIds: ["copy-input"] },
    ],
  },
  {
    semanticStepId: "start-pass",
    fallbackLabel: "Start a pass",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["start-pass"] },
      { blockId: "bubble-sort-typescript", lineIds: ["start-pass"] },
      { blockId: "bubble-sort-javascript", lineIds: ["start-pass"] },
      { blockId: "bubble-sort-python", lineIds: ["start-pass"] },
      { blockId: "bubble-sort-java", lineIds: ["start-pass"] },
    ],
  },
  {
    semanticStepId: "reset-swapped",
    fallbackLabel: "Reset swapped",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["reset-swapped"] },
      { blockId: "bubble-sort-typescript", lineIds: ["reset-swapped"] },
      { blockId: "bubble-sort-javascript", lineIds: ["reset-swapped"] },
      { blockId: "bubble-sort-python", lineIds: ["reset-swapped"] },
      { blockId: "bubble-sort-java", lineIds: ["reset-swapped"] },
    ],
  },
  {
    semanticStepId: "calculate-boundary",
    fallbackLabel: "Calculate unsorted boundary",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-typescript", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-javascript", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-python", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-java", lineIds: ["calculate-boundary"] },
    ],
  },
  {
    semanticStepId: "start-inner-loop",
    fallbackLabel: "Start inner loop",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["start-inner-loop"] },
      { blockId: "bubble-sort-typescript", lineIds: ["start-inner-loop"] },
      { blockId: "bubble-sort-javascript", lineIds: ["start-inner-loop"] },
      { blockId: "bubble-sort-python", lineIds: ["start-inner-loop"] },
      { blockId: "bubble-sort-java", lineIds: ["start-inner-loop"] },
    ],
  },
  {
    semanticStepId: "compare-adjacent",
    fallbackLabel: "Compare adjacent values",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["compare-adjacent"] },
      { blockId: "bubble-sort-typescript", lineIds: ["compare-adjacent"] },
      { blockId: "bubble-sort-javascript", lineIds: ["compare-adjacent"] },
      { blockId: "bubble-sort-python", lineIds: ["compare-adjacent"] },
      { blockId: "bubble-sort-java", lineIds: ["compare-adjacent"] },
    ],
  },
  {
    semanticStepId: "swap-values",
    fallbackLabel: "Swap descending neighbors",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["swap-values"] },
      { blockId: "bubble-sort-typescript", lineIds: ["swap-values-1", "swap-values-2"] },
      { blockId: "bubble-sort-javascript", lineIds: ["swap-values-1", "swap-values-2"] },
      { blockId: "bubble-sort-python", lineIds: ["swap-values-1", "swap-values-2", "swap-values-3", "swap-values-4"] },
      { blockId: "bubble-sort-java", lineIds: ["swap-values-1", "swap-values-2", "swap-values-3"] },
    ],
  },
  {
    semanticStepId: "record-swap",
    fallbackLabel: "Record that a swap happened",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["record-swap"] },
      { blockId: "bubble-sort-typescript", lineIds: ["record-swap"] },
      { blockId: "bubble-sort-javascript", lineIds: ["record-swap"] },
      { blockId: "bubble-sort-python", lineIds: ["record-swap"] },
      { blockId: "bubble-sort-java", lineIds: ["record-swap"] },
    ],
  },
  {
    semanticStepId: "mark-sorted-suffix",
    fallbackLabel: "Mark sorted suffix",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["mark-sorted-suffix"] },
      { blockId: "bubble-sort-typescript", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-javascript", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-python", lineIds: ["calculate-boundary"] },
      { blockId: "bubble-sort-java", lineIds: ["calculate-boundary"] },
    ],
  },
  {
    semanticStepId: "check-early-exit",
    fallbackLabel: "Stop early",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["check-early-exit"] },
      { blockId: "bubble-sort-typescript", lineIds: ["check-early-exit", "break"] },
      { blockId: "bubble-sort-javascript", lineIds: ["check-early-exit", "break"] },
      { blockId: "bubble-sort-python", lineIds: ["check-early-exit", "break"] },
      { blockId: "bubble-sort-java", lineIds: ["check-early-exit", "break"] },
    ],
  },
  {
    semanticStepId: "return-result",
    fallbackLabel: "Return sorted result",
    references: [
      { blockId: "bubble-sort-pseudocode", lineIds: ["return-result"] },
      { blockId: "bubble-sort-typescript", lineIds: ["return-result"] },
      { blockId: "bubble-sort-javascript", lineIds: ["return-result"] },
      { blockId: "bubble-sort-python", lineIds: ["return-result"] },
      { blockId: "bubble-sort-java", lineIds: ["return-result"] },
    ],
  },
];

export const bubbleSortSortingMetadata: SortingAlgorithmMetadata = {
  id: bubbleSortMetadata.algorithmId,
  name: "Bubble Sort",
  shortDescription: "Sorts by repeatedly comparing adjacent values and swapping descending pairs.",
  family: "EXCHANGE",
  stable: true,
  inPlace: true,
  adaptive: true,
  comparisonBased: true,
  complexity: bubbleSortComplexity,
  commonUseCases: ["Teaching nested loops", "Explaining adjacent swaps", "Demonstrating early exit"],
  majorWeaknesses: ["Too many comparisons for large arrays", "Rarely appropriate in production sorting"],
  prerequisiteConcepts: ["arrays", "loops", "comparisons", "swapping"],
};

function eventId(sequence: number): string {
  return createStableId("bubble", sequence);
}

function source(semanticStepId: string, lineId: string, line: number, label: string) {
  return {
    semanticStepId,
    blockId: "bubble-sort-pseudocode",
    lineId,
    line,
    label,
  };
}

function emit(
  events: AlgorithmEvent[],
  event: AlgorithmEventDraft,
): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as AlgorithmEvent);
}

export function bubbleSortTrace(input: Readonly<NumericArrayInput>): readonly AlgorithmEvent[] {
  const issues = validateNumericArrayInput(input);
  if (issues.length > 0) {
    throw new Error(issues.map((issue) => issue.message).join(" "));
  }

  const values = [...input.values];
  const events: AlgorithmEvent[] = [];

  emit(events, {
    type: "PHASE_CHANGED",
    phase: "outer-pass",
    source: source("start-pass", "start-pass", 2, "Start outer pass"),
    education: {
      explanation: "Begin scanning adjacent pairs in the unsorted prefix.",
      reason: "Bubble sort repeatedly moves larger values toward the finalized suffix.",
      concept: "incremental ordering",
    },
  });

  for (let pass = 0; pass < values.length - 1; pass += 1) {
    let swapped = false;
    emit(events, {
      type: "SET_VARIABLE",
      name: "pass",
      value: pass,
      source: source("start-pass", "start-pass", 2, "Track pass"),
      education: {
        explanation: `Start pass ${pass + 1}.`,
        reason: "Each pass can settle one more value at the end.",
        concept: "loop invariant",
        variables: ["pass"],
      },
    });
    emit(events, {
      type: "SET_VARIABLE",
      name: "swapped",
      value: false,
      source: source("reset-swapped", "reset-swapped", 3, "Reset swapped flag"),
      education: {
        explanation: "Reset the swapped flag before scanning this pass.",
        reason: "If no swap occurs, the algorithm can stop early.",
        concept: "early exit",
        variables: ["swapped"],
      },
    });

    for (let index = 0; index < values.length - pass - 1; index += 1) {
      const left = values[index];
      const right = values[index + 1];
      if (left === undefined || right === undefined) {
        throw new Error("Unexpected missing value during deterministic bubble sort.");
      }

      emit(events, {
        type: "SET_VARIABLE",
        name: "index",
        value: index,
        source: source("start-inner-loop", "start-inner-loop", 5, "Advance pair"),
        education: {
          explanation: `Inspect positions ${index} and ${index + 1}.`,
          concept: "adjacent comparison",
          variables: ["index"],
        },
      });

      emit(events, {
        type: "COMPARE_VALUES",
        indices: [index, index + 1],
        values: [left, right],
        source: source("compare-adjacent", "compare-adjacent", 6, "Compare adjacent values"),
        education: {
          explanation: `Compare ${left} and ${right}.`,
          reason:
            left > right
              ? `${left} is greater than ${right}, so the pair is out of order.`
              : `${left} is not greater than ${right}, so the pair stays in place.`,
          concept: "comparison",
          complexity: { operation: "comparison", contribution: "one adjacent comparison" },
          prompt: "Predict whether this comparison will cause a swap.",
        },
      });

      if (left > right) {
        values[index] = right;
        values[index + 1] = left;
        swapped = true;
        emit(events, {
          type: "SWAP_VALUES",
          indices: [index, index + 1],
          valuesBefore: [left, right],
          valuesAfter: [right, left],
          source: source("swap-values", "swap-values", 7, "Swap when descending"),
          education: {
            explanation: `Swap ${left} and ${right}.`,
            reason: "The larger value moves one step toward the finalized suffix.",
            concept: "adjacent swap",
            complexity: { operation: "swap", contribution: "constant-time exchange" },
          },
        });
        emit(events, {
          type: "SET_VARIABLE",
          name: "swapped",
          value: true,
          source: source("record-swap", "record-swap", 8, "Record swap"),
          education: {
            explanation: "Record that this pass changed the array.",
            reason: "A changed pass means another pass may still be needed.",
            concept: "early exit",
            variables: ["swapped"],
          },
        });
      }
    }

    emit(events, {
      type: "MARK_RANGE",
      start: values.length - pass - 1,
      end: values.length - 1,
      label: "finalized suffix",
      source: source("mark-sorted-suffix", "mark-sorted-suffix", 9, "Mark finalized suffix"),
      education: {
        explanation: "The largest value from this pass is now in the finalized suffix.",
        reason: "No later pass needs to compare beyond this boundary.",
        concept: "sorted region",
      },
    });

    if (!swapped) {
      emit(events, {
        type: "PHASE_CHANGED",
        phase: "early-exit",
        source: source("check-early-exit", "check-early-exit", 10, "Early exit"),
        education: {
          explanation: "Stop early because the pass made no swaps.",
          reason: "A full pass without swaps proves the remaining prefix is already sorted.",
          concept: "adaptive optimization",
        },
      });
      break;
    }
  }

  emit(events, {
    type: "MARK_RANGE",
    start: 0,
    end: values.length - 1,
    label: "finalized array",
    source: source("mark-sorted-suffix", "mark-sorted-suffix", 9, "Mark entire array finalized"),
    education: {
      explanation: "All values are now finalized in sorted order.",
      concept: "termination",
    },
  });

  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: [...values],
    source: source("return-result", "return-result", 11, "Return sorted result"),
    education: {
      explanation: "The array is sorted.",
      reason: "All adjacent inversions have been removed or proven absent.",
      concept: "termination",
    },
  });

  return events;
}

export function createBubbleSortExecutionTrace(
  input: readonly number[] | Readonly<NumericArrayInput>,
): AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot> {
  const inputValues: readonly number[] = Array.isArray(input)
    ? input
    : (input as Readonly<NumericArrayInput>).values;
  const normalizedInput: NumericArrayInput = { values: [...inputValues] };
  const initialSnapshot = createArraySnapshot(normalizedInput.values);
  const events = bubbleSortTrace(normalizedInput);
  const finalSnapshot = events.reduce(arraySnapshotReducer, initialSnapshot);
  const completion = events.at(-1);
  const result = completion?.type === "EXECUTION_COMPLETED" ? completion.result : finalSnapshot.values;

  validateTrace(initialSnapshot, events, finalSnapshot, arraySnapshotReducer);

  return {
    executionId: `bubble-sort:${normalizedInput.values.join(",")}`,
    algorithmId: bubbleSortMetadata.algorithmId,
    algorithmVersion: bubbleSortMetadata.algorithmVersion,
    input: normalizedInput,
    initialSnapshot,
    events,
    finalSnapshot,
    result,
    metadata: {
      eventCount: events.length,
    },
  };
}

export const bubbleSortDefinition: AlgorithmDefinition<
  NumericArrayInput,
  readonly number[],
  AlgorithmEvent,
  ArrayAlgorithmSnapshot
> = {
  id: bubbleSortMetadata.algorithmId,
  version: bubbleSortMetadata.algorithmVersion,
  category: "sorting",
  name: bubbleSortSortingMetadata.name,
  description: bubbleSortSortingMetadata.shortDescription,
  input: {
    defaultInput: defaultSortingInput,
    validate: validateNumericArrayInput,
  },
  execute: createBubbleSortExecutionTrace,
  reducer: arraySnapshotReducer,
  createInitialSnapshot: (input) => createArraySnapshot(input.values),
  metadata: {
    concepts: bubbleSortSortingMetadata.prerequisiteConcepts,
    complexity: bubbleSortComplexity,
    sourceBlocks: bubbleSortSourceBlocks,
    semanticSourceMap: bubbleSortSemanticSourceMap,
  },
};

export const bubbleSortLesson: AlgorithmLesson = {
  id: "bubble-sort-lesson",
  algorithmId: bubbleSortMetadata.algorithmId,
  title: "Bubble Sort",
  summary: "Order values using only adjacent comparisons and swaps.",
  learningObjectives: [
    "Explain how adjacent swaps move large values to the end.",
    "Trace pass, index, and swapped state through execution.",
    "Recognize why optimized bubble sort has a linear best case.",
  ],
  prerequisites: ["arrays", "loops", "comparisons"],
  intuition: {
    title: "Visual intuition",
    body: ["Large values repeatedly drift right until they enter the finalized suffix."],
  },
  mechanics: {
    title: "Mechanical execution",
    body: [
      "Each pass scans the unsorted prefix using adjacent comparisons.",
      "If the left value is greater than the right value, the pair swaps.",
      "The inner boundary shrinks because the largest remaining value settles at the end.",
      "The swapped flag allows an early exit when a pass finds no inversions.",
    ],
  },
  interviewReasoning: {
    title: "Interview reasoning",
    body: [
      "Bubble sort is rarely the best production choice, but it teaches invariants, nested loops, adjacent swaps, and operation counting.",
    ],
  },
  sourceBlocks: bubbleSortSourceBlocks,
  sourceMap: bubbleSortSemanticSourceMap,
  complexity: {
    summary: "Optimized bubble sort is adaptive: already sorted input finishes after one pass.",
    ...bubbleSortComplexity,
  },
  commonMistakes: [
    { id: "wrong-boundary", title: "Wrong inner-loop boundary", correction: "Stop before the finalized suffix." },
    { id: "not-resetting-swapped", title: "Failing to reset swapped", correction: "Set `swapped = false` at the start of every pass." },
    { id: "off-by-one", title: "Off-by-one comparison", correction: "Compare `index` with `index + 1` only while both are in range." },
    { id: "best-case-claim", title: "Claiming unconditional O(n)", correction: "The best case is O(n) only with early exit." },
    { id: "mutating-input", title: "Mutating readonly input", correction: "Copy caller input before sorting." },
    { id: "wrong-suffix", title: "Marking the wrong suffix", correction: "Finalize from `values.length - pass - 1` to the end." },
  ],
  predictions: [
    {
      id: "first-comparison",
      prompt: "Which pair is compared first?",
      trigger: { type: "BEFORE_EVENT_TYPE", eventType: "COMPARE_VALUES", occurrence: 1 },
      options: [
        { id: "positions-0-1", label: "Positions 0 and 1" },
        { id: "positions-1-2", label: "Positions 1 and 2" },
      ],
      correctOptionId: "positions-0-1",
      explanation: "Bubble sort starts at the left edge of the unsorted prefix.",
      concept: "adjacent comparison",
    },
    {
      id: "swap-descending",
      prompt: "Will 8 and 3 be swapped?",
      trigger: { type: "BEFORE_EVENT_TYPE", eventType: "SWAP_VALUES", occurrence: 1 },
      options: [
        { id: "yes", label: "Yes, 8 is greater than 3" },
        { id: "no", label: "No, the pair is already sorted" },
      ],
      correctOptionId: "yes",
      explanation: "Descending adjacent values swap in ascending bubble sort.",
      concept: "swap condition",
    },
    {
      id: "sorted-suffix",
      prompt: "Which region is finalized after the first full pass?",
      trigger: { type: "BEFORE_EVENT_TYPE", eventType: "MARK_RANGE", occurrence: 1 },
      options: [
        { id: "last-position", label: "The last position" },
        { id: "first-position", label: "The first position" },
      ],
      correctOptionId: "last-position",
      explanation: "The largest unsorted value bubbles to the right boundary.",
      concept: "sorted suffix",
    },
  ],
  reviewQuestions: [
    {
      id: "why-early-exit",
      prompt: "Why can optimized bubble sort stop when no swaps occur?",
      answer: "A full pass without swaps proves there are no adjacent inversions in the unsorted prefix.",
    },
  ],
};
