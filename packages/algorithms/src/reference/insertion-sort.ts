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
  type NumericArrayInput,
} from "../sorting/input";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "../sorting/source";

type AlgorithmEventDraft = AlgorithmEvent extends infer TEvent
  ? TEvent extends AlgorithmEvent
    ? Omit<TEvent, "id" | "sequence">
    : never
  : never;

export const insertionSortMetadata = {
  algorithmId: "insertion-sort",
  algorithmVersion: "1.4.0",
} as const;

export const insertionSortComplexity = {
  best: {
    class: "O(n)",
    label: "linear best case",
    note: "Already sorted input compares each key with the preceding value and performs no shifts.",
  },
  average: { class: "O(n^2)", label: "quadratic average case" },
  worst: {
    class: "O(n^2)",
    label: "quadratic worst case",
    note: "Reverse order makes every key move across the whole sorted prefix.",
  },
  space: { class: "O(1)", label: "constant extra space" },
} as const;

const sourceBlockIds = {
  pseudocode: "insertion-sort-pseudocode",
  typescript: "insertion-sort-typescript",
  javascript: "insertion-sort-javascript",
  python: "insertion-sort-python",
  java: "insertion-sort-java",
} as const;

export const insertionSortSemanticSteps = [
  "copy-input",
  "initialize-sorted-prefix",
  "start-pass",
  "save-key",
  "initialize-comparison-index",
  "compare-with-key",
  "shift-value-right",
  "move-comparison-left",
  "determine-insertion-position",
  "place-key",
  "mark-sorted-prefix",
  "return-result",
] as const;

export const insertionSortSourceBlocks: readonly AlgorithmSourceBlock[] = [
  {
    id: sourceBlockIds.pseudocode,
    language: "pseudocode",
    title: "Insertion Sort Pseudocode",
    lines: [
      { id: "copy-input", lineNumber: 1, code: "copy the input values", indentation: 0 },
      { id: "initialize-sorted-prefix", lineNumber: 2, code: "treat the first value as sorted", indentation: 0 },
      { id: "start-pass", lineNumber: 3, code: "for each remaining value", indentation: 0 },
      { id: "save-key", lineNumber: 4, code: "save the value as the key", indentation: 1 },
      { id: "initialize-comparison-index", lineNumber: 5, code: "start with the value immediately before it", indentation: 1 },
      { id: "compare-with-key", lineNumber: 6, code: "while the previous value is greater than the key", indentation: 1 },
      { id: "shift-value-right", lineNumber: 7, code: "shift the previous value one position right", indentation: 2 },
      { id: "move-comparison-left", lineNumber: 8, code: "move one position left", indentation: 2 },
      { id: "place-key", lineNumber: 9, code: "insert the key into the open position", indentation: 1 },
      { id: "mark-sorted-prefix", lineNumber: 10, code: "the sorted prefix grows by one", indentation: 1 },
      { id: "return-result", lineNumber: 11, code: "return the sorted values", indentation: 0 },
    ],
  },
  {
    id: sourceBlockIds.typescript,
    language: "typescript",
    title: "Insertion Sort TypeScript",
    lines: [
      { id: "function", lineNumber: 1, code: "export function insertionSort(input: readonly number[]): number[] {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
      { id: "start-pass-1", lineNumber: 3, code: "for (let passIndex = 1; passIndex < values.length; passIndex += 1) {", indentation: 1 },
      { id: "save-key", lineNumber: 4, code: "const key = values[passIndex];", indentation: 2 },
      { id: "initialize-comparison-index", lineNumber: 5, code: "let comparisonIndex = passIndex - 1;", indentation: 2 },
      { id: "compare-1", lineNumber: 6, code: "while (comparisonIndex >= 0 && values[comparisonIndex] > key) {", indentation: 2 },
      { id: "shift-value-right-1", lineNumber: 7, code: "values[comparisonIndex + 1] =", indentation: 3 },
      { id: "shift-value-right-2", lineNumber: 8, code: "values[comparisonIndex];", indentation: 4 },
      { id: "move-comparison-left", lineNumber: 9, code: "comparisonIndex -= 1;", indentation: 3 },
      { id: "close-while", lineNumber: 10, code: "}", indentation: 2 },
      { id: "place-key", lineNumber: 11, code: "values[comparisonIndex + 1] = key;", indentation: 2 },
      { id: "close-pass", lineNumber: 12, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 13, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 14, code: "}", indentation: 0 },
    ],
  },
  {
    id: sourceBlockIds.javascript,
    language: "javascript",
    title: "Insertion Sort JavaScript",
    lines: [
      { id: "function", lineNumber: 1, code: "function insertionSort(input) {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
      { id: "start-pass-1", lineNumber: 3, code: "for (let passIndex = 1; passIndex < values.length; passIndex += 1) {", indentation: 1 },
      { id: "save-key", lineNumber: 4, code: "const key = values[passIndex];", indentation: 2 },
      { id: "initialize-comparison-index", lineNumber: 5, code: "let comparisonIndex = passIndex - 1;", indentation: 2 },
      { id: "compare-1", lineNumber: 6, code: "while (comparisonIndex >= 0 && values[comparisonIndex] > key) {", indentation: 2 },
      { id: "shift-value-right-1", lineNumber: 7, code: "values[comparisonIndex + 1] =", indentation: 3 },
      { id: "shift-value-right-2", lineNumber: 8, code: "values[comparisonIndex];", indentation: 4 },
      { id: "move-comparison-left", lineNumber: 9, code: "comparisonIndex -= 1;", indentation: 3 },
      { id: "close-while", lineNumber: 10, code: "}", indentation: 2 },
      { id: "place-key", lineNumber: 11, code: "values[comparisonIndex + 1] = key;", indentation: 2 },
      { id: "close-pass", lineNumber: 12, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 13, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 14, code: "}", indentation: 0 },
    ],
  },
  {
    id: sourceBlockIds.python,
    language: "python",
    title: "Insertion Sort Python",
    lines: [
      { id: "function", lineNumber: 1, code: "def insertion_sort(input_values):", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "values = list(input_values)", indentation: 1 },
      { id: "start-pass", lineNumber: 3, code: "for pass_index in range(1, len(values)):", indentation: 1 },
      { id: "save-key", lineNumber: 4, code: "key = values[pass_index]", indentation: 2 },
      { id: "initialize-comparison-index", lineNumber: 5, code: "comparison_index = pass_index - 1", indentation: 2 },
      { id: "compare-1", lineNumber: 6, code: "while comparison_index >= 0 and values[comparison_index] > key:", indentation: 2 },
      { id: "shift-value-right-1", lineNumber: 7, code: "values[comparison_index + 1] = (", indentation: 3 },
      { id: "shift-value-right-2", lineNumber: 8, code: "values[comparison_index]", indentation: 4 },
      { id: "shift-value-right-3", lineNumber: 9, code: ")", indentation: 3 },
      { id: "move-comparison-left", lineNumber: 10, code: "comparison_index -= 1", indentation: 3 },
      { id: "place-key", lineNumber: 11, code: "values[comparison_index + 1] = key", indentation: 2 },
      { id: "return-result", lineNumber: 12, code: "return values", indentation: 1 },
    ],
  },
  {
    id: sourceBlockIds.java,
    language: "java",
    title: "Insertion Sort Java",
    lines: [
      { id: "function", lineNumber: 1, code: "public static int[] insertionSort(int[] input) {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "int[] values = input.clone();", indentation: 1 },
      { id: "start-pass-1", lineNumber: 3, code: "for (int passIndex = 1; passIndex < values.length; passIndex++) {", indentation: 1 },
      { id: "save-key", lineNumber: 4, code: "int key = values[passIndex];", indentation: 2 },
      { id: "initialize-comparison-index", lineNumber: 5, code: "int comparisonIndex = passIndex - 1;", indentation: 2 },
      { id: "compare-1", lineNumber: 6, code: "while (comparisonIndex >= 0 && values[comparisonIndex] > key) {", indentation: 2 },
      { id: "shift-value-right-1", lineNumber: 7, code: "values[comparisonIndex + 1] =", indentation: 3 },
      { id: "shift-value-right-2", lineNumber: 8, code: "values[comparisonIndex];", indentation: 4 },
      { id: "move-comparison-left", lineNumber: 9, code: "comparisonIndex--;", indentation: 3 },
      { id: "close-while", lineNumber: 10, code: "}", indentation: 2 },
      { id: "place-key", lineNumber: 11, code: "values[comparisonIndex + 1] = key;", indentation: 2 },
      { id: "close-pass", lineNumber: 12, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 13, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 14, code: "}", indentation: 0 },
    ],
  },
];

function refs(semanticStepId: (typeof insertionSortSemanticSteps)[number], fallbackLabel: string, ids: Record<keyof typeof sourceBlockIds, readonly string[]>): SemanticSourceReference {
  return {
    semanticStepId,
    fallbackLabel,
    references: [
      { blockId: sourceBlockIds.pseudocode, lineIds: ids.pseudocode },
      { blockId: sourceBlockIds.typescript, lineIds: ids.typescript },
      { blockId: sourceBlockIds.javascript, lineIds: ids.javascript },
      { blockId: sourceBlockIds.python, lineIds: ids.python },
      { blockId: sourceBlockIds.java, lineIds: ids.java },
    ],
  };
}

export const insertionSortSemanticSourceMap: readonly SemanticSourceReference[] = [
  refs("copy-input", "Copy input", { pseudocode: ["copy-input"], typescript: ["copy-input"], javascript: ["copy-input"], python: ["copy-input"], java: ["copy-input"] }),
  refs("initialize-sorted-prefix", "Initialize sorted prefix", { pseudocode: ["initialize-sorted-prefix"], typescript: ["start-pass-1"], javascript: ["start-pass-1"], python: ["start-pass"], java: ["start-pass-1"] }),
  refs("start-pass", "Start pass", { pseudocode: ["start-pass"], typescript: ["start-pass-1"], javascript: ["start-pass-1"], python: ["start-pass"], java: ["start-pass-1"] }),
  refs("save-key", "Save key", { pseudocode: ["save-key"], typescript: ["save-key"], javascript: ["save-key"], python: ["save-key"], java: ["save-key"] }),
  refs("initialize-comparison-index", "Initialize comparison index", { pseudocode: ["initialize-comparison-index"], typescript: ["initialize-comparison-index"], javascript: ["initialize-comparison-index"], python: ["initialize-comparison-index"], java: ["initialize-comparison-index"] }),
  refs("compare-with-key", "Compare with key", { pseudocode: ["compare-with-key"], typescript: ["compare-1"], javascript: ["compare-1"], python: ["compare-1"], java: ["compare-1"] }),
  refs("shift-value-right", "Shift value right", { pseudocode: ["shift-value-right"], typescript: ["shift-value-right-1", "shift-value-right-2"], javascript: ["shift-value-right-1", "shift-value-right-2"], python: ["shift-value-right-1", "shift-value-right-2", "shift-value-right-3"], java: ["shift-value-right-1", "shift-value-right-2"] }),
  refs("move-comparison-left", "Move left", { pseudocode: ["move-comparison-left"], typescript: ["move-comparison-left"], javascript: ["move-comparison-left"], python: ["move-comparison-left"], java: ["move-comparison-left"] }),
  refs("determine-insertion-position", "Find insertion position", { pseudocode: ["compare-with-key"], typescript: ["compare-1"], javascript: ["compare-1"], python: ["compare-1"], java: ["compare-1"] }),
  refs("place-key", "Place key", { pseudocode: ["place-key"], typescript: ["place-key"], javascript: ["place-key"], python: ["place-key"], java: ["place-key"] }),
  refs("mark-sorted-prefix", "Grow sorted prefix", { pseudocode: ["mark-sorted-prefix"], typescript: ["start-pass-1"], javascript: ["start-pass-1"], python: ["start-pass"], java: ["start-pass-1"] }),
  refs("return-result", "Return sorted result", { pseudocode: ["return-result"], typescript: ["return-result"], javascript: ["return-result"], python: ["return-result"], java: ["return-result"] }),
];

export const insertionSortSortingMetadata: SortingAlgorithmMetadata = {
  id: insertionSortMetadata.algorithmId,
  name: "Insertion Sort",
  shortDescription: "Grow a sorted prefix by inserting each new value into position.",
  family: "INSERTION",
  stable: true,
  inPlace: true,
  adaptive: true,
  comparisonBased: true,
  complexity: insertionSortComplexity,
  commonUseCases: ["Nearly sorted data", "Small arrays", "Online insertion into a sorted prefix"],
  majorWeaknesses: ["Quadratic shifts in reverse order", "Too much data movement for large random arrays"],
  prerequisiteConcepts: ["arrays", "loops", "comparisons", "loop invariants"],
};

function eventId(sequence: number): string {
  return createStableId("insertion", sequence);
}

function source(semanticStepId: string, lineId: string, line: number, label: string) {
  return { semanticStepId, blockId: sourceBlockIds.pseudocode, lineId, line, label };
}

function emit(events: AlgorithmEvent[], event: AlgorithmEventDraft): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as AlgorithmEvent);
}

function valueAt(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new Error("Unexpected missing value during deterministic insertion sort.");
  }
  return value;
}

export function insertionSortTrace(input: Readonly<NumericArrayInput>): readonly AlgorithmEvent[] {
  const issues = input.values
    .map((value, index) =>
      Number.isFinite(value)
        ? null
        : { code: "SORTING_INPUT_NOT_FINITE", message: `Value ${index + 1} must be a finite number.` },
    )
    .filter((issue): issue is { code: string; message: string } => Boolean(issue));
  if (issues.length > 0) {
    throw new Error(issues.map((issue) => issue.message).join(" "));
  }

  const values = [...input.values];
  const events: AlgorithmEvent[] = [];

  emit(events, {
    type: "PHASE_CHANGED",
    phase: values.length <= 1 ? "complete" : "selecting-key",
    source: source("initialize-sorted-prefix", "initialize-sorted-prefix", 2, "Initialize sorted prefix"),
    education: {
      explanation: values.length <= 1 ? "The array is already sorted." : "Treat the first value as the initial sorted prefix.",
      reason: "Before each pass, every value to the left of the current key is sorted.",
      concept: "sorted prefix invariant",
    },
  });

  if (values.length > 0) {
    emit(events, {
      type: "MARK_RANGE",
      start: 0,
      end: 0,
      label: "sorted prefix",
      source: source("initialize-sorted-prefix", "initialize-sorted-prefix", 2, "Mark initial prefix"),
      education: {
        explanation: "The first value forms a sorted prefix of length one.",
        reason: "A single value is already sorted.",
        concept: "base case",
      },
    });
  }

  for (let passIndex = 1; passIndex < values.length; passIndex += 1) {
    const key = valueAt(values, passIndex);
    emit(events, {
      type: "SET_VARIABLE",
      name: "passIndex",
      value: passIndex,
      source: source("start-pass", "start-pass", 3, "Start pass"),
      education: {
        explanation: `Pass ${passIndex} chooses the value at index ${passIndex}.`,
        reason: "The prefix to its left is already sorted.",
        concept: "sorted prefix invariant",
        variables: ["passIndex"],
      },
    });
    emit(events, {
      type: "READ_VALUE",
      index: passIndex,
      value: key,
      variable: "keyValue",
      source: source("save-key", "save-key", 4, "Save key"),
      education: {
        explanation: `${key} is saved as the key.`,
        reason: "The key must be kept outside the array while larger values shift right.",
        concept: "saved key",
      },
    });
    emit(events, {
      type: "SET_VARIABLE",
      name: "keyValue",
      value: key,
      source: source("save-key", "save-key", 4, "Track key value"),
      education: {
        explanation: `${key} is the current key.`,
        reason: "The visualizer keeps the key visible even if its original slot is overwritten.",
        concept: "saved key",
        variables: ["keyValue"],
      },
    });
    emit(events, { type: "SET_VARIABLE", name: "keyOriginIndex", value: passIndex, source: source("save-key", "save-key", 4, "Track key origin") });

    let comparisonIndex = passIndex - 1;
    emit(events, {
      type: "SET_VARIABLE",
      name: "comparisonIndex",
      value: comparisonIndex,
      source: source("initialize-comparison-index", "initialize-comparison-index", 5, "Initialize comparison index"),
      education: {
        explanation: "Start checking the sorted prefix immediately to the left of the key.",
        reason: "Insertion Sort searches from right to left for the opening.",
        concept: "reverse scan",
        variables: ["comparisonIndex"],
      },
    });

    while (comparisonIndex >= 0) {
      const comparedValue = valueAt(values, comparisonIndex);
      emit(events, {
        type: "PHASE_CHANGED",
        phase: "scanning-sorted-prefix",
        source: source("compare-with-key", "compare-with-key", 6, "Compare with key"),
        education: {
          explanation: "Check the value before the key.",
          reason: "Larger values must move right to make room.",
          concept: "insertion position search",
        },
      });
      emit(events, {
        type: "COMPARE_VALUES",
        indices: [comparisonIndex, passIndex],
        values: [comparedValue, key],
        source: source("compare-with-key", "compare-with-key", 6, "Compare with key"),
        education: {
          explanation: `${comparedValue} is compared with the key, ${key}.`,
          reason:
            comparedValue > key
              ? `${comparedValue} is greater than ${key}, so it shifts one position to the right.`
              : `${comparedValue} is not greater than ${key}, so the insertion position was found.`,
          concept: "stable comparison",
          complexity: { operation: "comparison", contribution: "one comparison against the saved key" },
        },
      });

      if (comparedValue <= key) {
        emit(events, {
          type: "PHASE_CHANGED",
          phase: "placing-key",
          source: source("determine-insertion-position", "compare-with-key", 6, "Found insertion position"),
          education: {
            explanation: `${comparedValue} is not greater than ${key}, so the key belongs immediately after it.`,
            reason: "Values equal to the key do not shift, which preserves stability.",
            concept: "stable insertion",
          },
        });
        break;
      }

      const targetIndex = comparisonIndex + 1;
      const previousTargetValue = valueAt(values, targetIndex);
      values[targetIndex] = comparedValue;
      emit(events, {
        type: "PHASE_CHANGED",
        phase: "shifting-value",
        source: source("shift-value-right", "shift-value-right", 7, "Shift value right"),
        education: {
          explanation: "Make room for the key.",
          reason: `${comparedValue} is greater than ${key}, so it shifts one position to the right.`,
          concept: "right shift",
        },
      });
      emit(events, {
        type: "WRITE_VALUE",
        index: targetIndex,
        previousValue: previousTargetValue,
        value: comparedValue,
        source: source("shift-value-right", "shift-value-right", 7, "Shift value right"),
        education: {
          explanation: `${comparedValue} shifts from index ${comparisonIndex} to index ${targetIndex}.`,
          reason: "A shift is one array write, not a swap.",
          concept: "right shift",
          complexity: { operation: "shift", contribution: "one shift and one array write" },
        },
      });
      emit(events, { type: "SET_VARIABLE", name: "shiftedIndex", value: targetIndex, source: source("shift-value-right", "shift-value-right", 7, "Track shifted value") });
      comparisonIndex -= 1;
      emit(events, {
        type: "SET_VARIABLE",
        name: "comparisonIndex",
        value: comparisonIndex,
        source: source("move-comparison-left", "move-comparison-left", 8, "Move left"),
        education: {
          explanation: comparisonIndex >= 0 ? "The key may belong earlier in the sorted prefix." : "The key belongs at the beginning.",
          reason: "After shifting a larger value, the scan continues one position left.",
          concept: "reverse scan",
          variables: ["comparisonIndex"],
        },
      });
    }

    const insertionIndex = comparisonIndex + 1;
    emit(events, {
      type: "SET_VARIABLE",
      name: "insertionIndex",
      value: insertionIndex,
      source: source("determine-insertion-position", "compare-with-key", 6, "Track insertion position"),
      education: {
        explanation: `The key will be inserted at index ${insertionIndex}.`,
        reason: "Every larger prefix value to the right of that opening has shifted.",
        concept: "insertion position",
        variables: ["insertionIndex"],
      },
    });

    if (insertionIndex !== passIndex) {
      const previousValue = valueAt(values, insertionIndex);
      values[insertionIndex] = key;
      emit(events, {
        type: "WRITE_VALUE",
        index: insertionIndex,
        previousValue,
        value: key,
        source: source("place-key", "place-key", 9, "Place key"),
        education: {
          explanation: `${key} is written into the open position.`,
          reason: "The saved key returns to the array after larger values made room.",
          concept: "key placement",
          complexity: { operation: "key placement", contribution: "one array write when the key moves" },
        },
      });
    } else {
      emit(events, {
        type: "PHASE_CHANGED",
        phase: "placing-key",
        source: source("place-key", "place-key", 9, "No shift required"),
        education: {
          explanation: "The key is already in the correct position.",
          reason: "The preceding value is not greater than the key, so no array write is needed.",
          concept: "adaptive no-shift pass",
        },
      });
    }

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "growing-sorted-prefix",
      source: source("mark-sorted-prefix", "mark-sorted-prefix", 10, "Grow sorted prefix"),
      education: {
        explanation: "The sorted prefix grows.",
        reason: "Everything through this position is now sorted.",
        concept: "sorted prefix invariant",
      },
    });
    emit(events, {
      type: "MARK_RANGE",
      start: 0,
      end: passIndex,
      label: "sorted prefix",
      source: source("mark-sorted-prefix", "mark-sorted-prefix", 10, "Mark sorted prefix"),
      education: {
        explanation: `Positions 0 through ${passIndex} now contain the original prefix values in sorted order.`,
        reason: "The pass inserted the saved key into the already sorted prefix.",
        concept: "loop invariant",
      },
    });
  }

  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: [...values],
    source: source("return-result", "return-result", 11, "Return sorted result"),
    education: {
      explanation: "Sorting complete.",
      reason: "The sorted prefix covers the full array.",
      concept: "termination",
    },
  });

  return events;
}

export function createInsertionSortExecutionTrace(
  input: readonly number[] | Readonly<NumericArrayInput>,
): AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot> {
  const inputValues: readonly number[] = Array.isArray(input)
    ? input
    : (input as Readonly<NumericArrayInput>).values;
  const normalizedInput: NumericArrayInput = { values: [...inputValues] };
  const initialSnapshot = createArraySnapshot(normalizedInput.values);
  const events = insertionSortTrace(normalizedInput);
  const finalSnapshot = events.reduce(arraySnapshotReducer, initialSnapshot);
  const completion = events.at(-1);
  const result = completion?.type === "EXECUTION_COMPLETED" ? completion.result : finalSnapshot.values;

  validateTrace(initialSnapshot, events, finalSnapshot, arraySnapshotReducer);

  return {
    executionId: `insertion-sort:${normalizedInput.values.join(",")}`,
    algorithmId: insertionSortMetadata.algorithmId,
    algorithmVersion: insertionSortMetadata.algorithmVersion,
    input: normalizedInput,
    initialSnapshot,
    events,
    finalSnapshot,
    result,
    metadata: { eventCount: events.length },
  };
}

export const insertionSortDefinition: AlgorithmDefinition<
  NumericArrayInput,
  readonly number[],
  AlgorithmEvent,
  ArrayAlgorithmSnapshot
> = {
  id: insertionSortMetadata.algorithmId,
  version: insertionSortMetadata.algorithmVersion,
  category: "sorting",
  name: insertionSortSortingMetadata.name,
  description: insertionSortSortingMetadata.shortDescription,
  input: {
    defaultInput: defaultSortingInput,
    validate: (input) =>
      input.values
        .map((value, index) =>
          Number.isFinite(value)
            ? null
            : { code: "SORTING_INPUT_NOT_FINITE", message: `Value ${index + 1} must be a finite number.` },
        )
        .filter((issue): issue is { code: string; message: string } => Boolean(issue)),
  },
  execute: createInsertionSortExecutionTrace,
  reducer: arraySnapshotReducer,
  createInitialSnapshot: (input) => createArraySnapshot(input.values),
  metadata: {
    concepts: insertionSortSortingMetadata.prerequisiteConcepts,
    complexity: insertionSortComplexity,
    sourceBlocks: insertionSortSourceBlocks,
    semanticSourceMap: insertionSortSemanticSourceMap,
  },
};

export const insertionSortLesson: AlgorithmLesson = {
  id: "insertion-sort-lesson",
  algorithmId: insertionSortMetadata.algorithmId,
  title: "Insertion Sort",
  summary: "Grow a sorted prefix by saving each key, shifting larger values right, and inserting the key into the opening.",
  learningObjectives: [
    "Explain the sorted-prefix invariant before and after each pass.",
    "Distinguish shifts and key placements from swaps.",
    "Recognize why Insertion Sort adapts well to nearly sorted input.",
  ],
  prerequisites: ["arrays", "loops", "comparisons", "loop invariants"],
  intuition: {
    title: "The big idea",
    body: ["Insertion Sort grows a sorted prefix by taking one new value at a time and inserting it into the correct position."],
  },
  mechanics: {
    title: "How each pass works",
    body: [
      "Save the next unsorted value as the key.",
      "Compare the key against the sorted prefix from right to left.",
      "Shift larger values one position right, insert the key into the opening, and grow the sorted prefix.",
      "Before each pass begins, the prefix to the left of the current key is already sorted.",
      "When the input is nearly sorted, many passes compare once and perform no shifts.",
    ],
  },
  interviewReasoning: {
    title: "Interview reasoning",
    body: [
      "Insertion Sort is useful for discussing loop invariants, maintaining a sorted prefix, shifting versus swapping, adaptive behavior, stable sorting, and online processing.",
      "Bubble Sort uses adjacent comparisons and swaps to grow a sorted suffix. Selection Sort scans for the minimum and grows a sorted prefix with few swaps. Insertion Sort inserts each key into a sorted prefix and adapts when few shifts are needed.",
    ],
  },
  sourceBlocks: insertionSortSourceBlocks,
  sourceMap: insertionSortSemanticSourceMap,
  complexity: {
    summary: "Insertion Sort is linear when values are already ordered, but reverse order produces about n(n - 1) / 2 comparisons and shifts.",
    ...insertionSortComplexity,
  },
  commonMistakes: [
    { id: "start-index", title: "Starting from index 0", correction: "Start at index 1 because the first value is already a sorted prefix." },
    { id: "not-saving-key", title: "Failing to save the key", correction: "Store the key before shifting values over its original slot." },
    { id: "swapping", title: "Counting shifts as swaps", correction: "This implementation shifts larger values right and then writes the key once." },
    { id: "boundary", title: "Incorrect left boundary", correction: "Keep scanning while `comparisonIndex >= 0`." },
    { id: "wrong-insert-index", title: "Writing at comparisonIndex", correction: "Insert at `comparisonIndex + 1` after the scan stops." },
    { id: "stability", title: "Using >= in the comparison", correction: "Use `>` so equal values keep their relative order." },
    { id: "lost-key", title: "Losing the key value", correction: "Keep the saved key visible while its original position may be overwritten." },
    { id: "mutating-input", title: "Mutating readonly caller input", correction: "Copy caller input before sorting." },
  ],
  predictions: [],
  reviewQuestions: [
    {
      id: "why-adaptive",
      prompt: "Why can Insertion Sort be fast on nearly sorted input?",
      answer: "Few values need to shift, so many passes perform only one comparison before the sorted prefix grows.",
    },
  ],
};
