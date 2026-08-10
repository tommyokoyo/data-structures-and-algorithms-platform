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

export const selectionSortMetadata = {
  algorithmId: "selection-sort",
  algorithmVersion: "1.3.0",
} as const;

export const selectionSortComplexity = {
  best: {
    class: "O(n^2)",
    label: "quadratic best case",
    note: "Selection Sort still scans each remaining unsorted region even when every value is already in place.",
  },
  average: { class: "O(n^2)", label: "quadratic average case" },
  worst: { class: "O(n^2)", label: "quadratic worst case" },
  space: { class: "O(1)", label: "constant extra space" },
} as const;

const sourceBlockIds = {
  pseudocode: "selection-sort-pseudocode",
  typescript: "selection-sort-typescript",
  javascript: "selection-sort-javascript",
  python: "selection-sort-python",
  java: "selection-sort-java",
} as const;

export const selectionSortSemanticSteps = [
  "copy-input",
  "start-pass",
  "initialize-minimum",
  "start-scan",
  "compare-with-minimum",
  "update-minimum",
  "finish-scan",
  "check-placement",
  "swap-minimum",
  "mark-sorted-position",
  "return-result",
] as const;

export const selectionSortSourceBlocks: readonly AlgorithmSourceBlock[] = [
  {
    id: sourceBlockIds.pseudocode,
    language: "pseudocode",
    title: "Selection Sort Pseudocode",
    lines: [
      { id: "copy-input", lineNumber: 1, code: "copy the input values", indentation: 0, explanation: "Work on a separate list so the original input is preserved." },
      { id: "start-pass", lineNumber: 2, code: "for each position in the array", indentation: 0, explanation: "Each pass chooses the next sorted position." },
      { id: "initialize-minimum", lineNumber: 3, code: "minimum position = current position", indentation: 1, explanation: "The first unsorted value is the first minimum candidate." },
      { id: "start-scan", lineNumber: 4, code: "scan the remaining unsorted values", indentation: 1, explanation: "Every later value must be checked." },
      { id: "compare-with-minimum", lineNumber: 5, code: "if the scanned value is smaller than the minimum", indentation: 2, explanation: "The scan compares against the remembered minimum, not always the pass position." },
      { id: "update-minimum", lineNumber: 6, code: "remember the scanned position as the new minimum", indentation: 3, explanation: "The candidate changes only when a smaller value appears." },
      { id: "check-placement", lineNumber: 7, code: "if the minimum is not already at the current position", indentation: 1, explanation: "A pass may finish without a swap." },
      { id: "swap-minimum", lineNumber: 8, code: "swap the values", indentation: 2, explanation: "Selection Sort places the minimum directly, even from far away." },
      { id: "mark-sorted-position", lineNumber: 9, code: "mark the current position as sorted", indentation: 1, explanation: "The sorted prefix grows by one position." },
      { id: "return-result", lineNumber: 10, code: "return the sorted values", indentation: 0, explanation: "The algorithm returns the sorted copy." },
    ],
  },
  {
    id: sourceBlockIds.typescript,
    language: "typescript",
    title: "Selection Sort TypeScript",
    lines: [
      { id: "function", lineNumber: 1, code: "export function selectionSort(input: readonly number[]): number[] {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
      { id: "start-pass-1", lineNumber: 3, code: "for (", indentation: 1 },
      { id: "start-pass-2", lineNumber: 4, code: "let passIndex = 0;", indentation: 2 },
      { id: "start-pass-3", lineNumber: 5, code: "passIndex < values.length - 1;", indentation: 2 },
      { id: "start-pass-4", lineNumber: 6, code: "passIndex += 1", indentation: 2 },
      { id: "start-pass-5", lineNumber: 7, code: ") {", indentation: 1 },
      { id: "initialize-minimum", lineNumber: 8, code: "let minimumIndex = passIndex;", indentation: 2 },
      { id: "start-scan-1", lineNumber: 9, code: "for (", indentation: 2 },
      { id: "start-scan-2", lineNumber: 10, code: "let scanIndex = passIndex + 1;", indentation: 3 },
      { id: "start-scan-3", lineNumber: 11, code: "scanIndex < values.length;", indentation: 3 },
      { id: "start-scan-4", lineNumber: 12, code: "scanIndex += 1", indentation: 3 },
      { id: "start-scan-5", lineNumber: 13, code: ") {", indentation: 2 },
      { id: "compare-1", lineNumber: 14, code: "if (", indentation: 3 },
      { id: "compare-2", lineNumber: 15, code: "values[scanIndex] < values[minimumIndex]", indentation: 4 },
      { id: "compare-3", lineNumber: 16, code: ") {", indentation: 3 },
      { id: "update-minimum", lineNumber: 17, code: "minimumIndex = scanIndex;", indentation: 4 },
      { id: "close-compare", lineNumber: 18, code: "}", indentation: 3 },
      { id: "finish-scan", lineNumber: 19, code: "}", indentation: 2 },
      { id: "check-placement", lineNumber: 20, code: "if (minimumIndex !== passIndex) {", indentation: 2 },
      { id: "swap-1", lineNumber: 21, code: "[values[passIndex], values[minimumIndex]] =", indentation: 3 },
      { id: "swap-2", lineNumber: 22, code: "[values[minimumIndex], values[passIndex]];", indentation: 4 },
      { id: "close-placement", lineNumber: 23, code: "}", indentation: 2 },
      { id: "close-pass", lineNumber: 24, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 25, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 26, code: "}", indentation: 0 },
    ],
  },
  {
    id: sourceBlockIds.javascript,
    language: "javascript",
    title: "Selection Sort JavaScript",
    lines: [
      { id: "function", lineNumber: 1, code: "function selectionSort(input) {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
      { id: "start-pass-1", lineNumber: 3, code: "for (", indentation: 1 },
      { id: "start-pass-2", lineNumber: 4, code: "let passIndex = 0;", indentation: 2 },
      { id: "start-pass-3", lineNumber: 5, code: "passIndex < values.length - 1;", indentation: 2 },
      { id: "start-pass-4", lineNumber: 6, code: "passIndex += 1", indentation: 2 },
      { id: "start-pass-5", lineNumber: 7, code: ") {", indentation: 1 },
      { id: "initialize-minimum", lineNumber: 8, code: "let minimumIndex = passIndex;", indentation: 2 },
      { id: "start-scan-1", lineNumber: 9, code: "for (", indentation: 2 },
      { id: "start-scan-2", lineNumber: 10, code: "let scanIndex = passIndex + 1;", indentation: 3 },
      { id: "start-scan-3", lineNumber: 11, code: "scanIndex < values.length;", indentation: 3 },
      { id: "start-scan-4", lineNumber: 12, code: "scanIndex += 1", indentation: 3 },
      { id: "start-scan-5", lineNumber: 13, code: ") {", indentation: 2 },
      { id: "compare-1", lineNumber: 14, code: "if (", indentation: 3 },
      { id: "compare-2", lineNumber: 15, code: "values[scanIndex] < values[minimumIndex]", indentation: 4 },
      { id: "compare-3", lineNumber: 16, code: ") {", indentation: 3 },
      { id: "update-minimum", lineNumber: 17, code: "minimumIndex = scanIndex;", indentation: 4 },
      { id: "close-compare", lineNumber: 18, code: "}", indentation: 3 },
      { id: "finish-scan", lineNumber: 19, code: "}", indentation: 2 },
      { id: "check-placement", lineNumber: 20, code: "if (minimumIndex !== passIndex) {", indentation: 2 },
      { id: "swap-1", lineNumber: 21, code: "[values[passIndex], values[minimumIndex]] =", indentation: 3 },
      { id: "swap-2", lineNumber: 22, code: "[values[minimumIndex], values[passIndex]];", indentation: 4 },
      { id: "close-placement", lineNumber: 23, code: "}", indentation: 2 },
      { id: "close-pass", lineNumber: 24, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 25, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 26, code: "}", indentation: 0 },
    ],
  },
  {
    id: sourceBlockIds.python,
    language: "python",
    title: "Selection Sort Python",
    lines: [
      { id: "function", lineNumber: 1, code: "def selection_sort(input_values):", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "values = list(input_values)", indentation: 1 },
      { id: "start-pass", lineNumber: 3, code: "for pass_index in range(len(values) - 1):", indentation: 1 },
      { id: "initialize-minimum", lineNumber: 4, code: "minimum_index = pass_index", indentation: 2 },
      { id: "start-scan-1", lineNumber: 5, code: "for scan_index in range(", indentation: 2 },
      { id: "start-scan-2", lineNumber: 6, code: "pass_index + 1,", indentation: 3 },
      { id: "start-scan-3", lineNumber: 7, code: "len(values),", indentation: 3 },
      { id: "start-scan-4", lineNumber: 8, code: "):", indentation: 2 },
      { id: "compare-1", lineNumber: 9, code: "if (", indentation: 3 },
      { id: "compare-2", lineNumber: 10, code: "values[scan_index]", indentation: 4 },
      { id: "compare-3", lineNumber: 11, code: "< values[minimum_index]", indentation: 4 },
      { id: "compare-4", lineNumber: 12, code: "):", indentation: 3 },
      { id: "update-minimum", lineNumber: 13, code: "minimum_index = scan_index", indentation: 4 },
      { id: "check-placement", lineNumber: 14, code: "if minimum_index != pass_index:", indentation: 2 },
      { id: "swap-1", lineNumber: 15, code: "values[pass_index], values[minimum_index] = (", indentation: 3 },
      { id: "swap-2", lineNumber: 16, code: "values[minimum_index],", indentation: 4 },
      { id: "swap-3", lineNumber: 17, code: "values[pass_index],", indentation: 4 },
      { id: "swap-4", lineNumber: 18, code: ")", indentation: 3 },
      { id: "return-result", lineNumber: 19, code: "return values", indentation: 1 },
    ],
  },
  {
    id: sourceBlockIds.java,
    language: "java",
    title: "Selection Sort Java",
    lines: [
      { id: "function", lineNumber: 1, code: "public static int[] selectionSort(int[] input) {", indentation: 0 },
      { id: "copy-input", lineNumber: 2, code: "int[] values = input.clone();", indentation: 1 },
      { id: "start-pass-1", lineNumber: 3, code: "for (", indentation: 1 },
      { id: "start-pass-2", lineNumber: 4, code: "int passIndex = 0;", indentation: 2 },
      { id: "start-pass-3", lineNumber: 5, code: "passIndex < values.length - 1;", indentation: 2 },
      { id: "start-pass-4", lineNumber: 6, code: "passIndex++", indentation: 2 },
      { id: "start-pass-5", lineNumber: 7, code: ") {", indentation: 1 },
      { id: "initialize-minimum", lineNumber: 8, code: "int minimumIndex = passIndex;", indentation: 2 },
      { id: "start-scan-1", lineNumber: 9, code: "for (", indentation: 2 },
      { id: "start-scan-2", lineNumber: 10, code: "int scanIndex = passIndex + 1;", indentation: 3 },
      { id: "start-scan-3", lineNumber: 11, code: "scanIndex < values.length;", indentation: 3 },
      { id: "start-scan-4", lineNumber: 12, code: "scanIndex++", indentation: 3 },
      { id: "start-scan-5", lineNumber: 13, code: ") {", indentation: 2 },
      { id: "compare-1", lineNumber: 14, code: "if (", indentation: 3 },
      { id: "compare-2", lineNumber: 15, code: "values[scanIndex]", indentation: 4 },
      { id: "compare-3", lineNumber: 16, code: "< values[minimumIndex]", indentation: 4 },
      { id: "compare-4", lineNumber: 17, code: ") {", indentation: 3 },
      { id: "update-minimum", lineNumber: 18, code: "minimumIndex = scanIndex;", indentation: 4 },
      { id: "close-compare", lineNumber: 19, code: "}", indentation: 3 },
      { id: "finish-scan", lineNumber: 20, code: "}", indentation: 2 },
      { id: "check-placement", lineNumber: 21, code: "if (minimumIndex != passIndex) {", indentation: 2 },
      { id: "swap-1", lineNumber: 22, code: "int temporary = values[passIndex];", indentation: 3 },
      { id: "swap-2", lineNumber: 23, code: "values[passIndex] = values[minimumIndex];", indentation: 3 },
      { id: "swap-3", lineNumber: 24, code: "values[minimumIndex] = temporary;", indentation: 3 },
      { id: "close-placement", lineNumber: 25, code: "}", indentation: 2 },
      { id: "close-pass", lineNumber: 26, code: "}", indentation: 1 },
      { id: "return-result", lineNumber: 27, code: "return values;", indentation: 1 },
      { id: "close-function", lineNumber: 28, code: "}", indentation: 0 },
    ],
  },
];

function refs(semanticStepId: (typeof selectionSortSemanticSteps)[number], fallbackLabel: string, ids: Record<keyof typeof sourceBlockIds, readonly string[]>): SemanticSourceReference {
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

export const selectionSortSemanticSourceMap: readonly SemanticSourceReference[] = [
  refs("copy-input", "Copy input", { pseudocode: ["copy-input"], typescript: ["copy-input"], javascript: ["copy-input"], python: ["copy-input"], java: ["copy-input"] }),
  refs("start-pass", "Start a pass", { pseudocode: ["start-pass"], typescript: ["start-pass-1", "start-pass-2", "start-pass-3", "start-pass-4", "start-pass-5"], javascript: ["start-pass-1", "start-pass-2", "start-pass-3", "start-pass-4", "start-pass-5"], python: ["start-pass"], java: ["start-pass-1", "start-pass-2", "start-pass-3", "start-pass-4", "start-pass-5"] }),
  refs("initialize-minimum", "Initialize minimum", { pseudocode: ["initialize-minimum"], typescript: ["initialize-minimum"], javascript: ["initialize-minimum"], python: ["initialize-minimum"], java: ["initialize-minimum"] }),
  refs("start-scan", "Scan unsorted region", { pseudocode: ["start-scan"], typescript: ["start-scan-1", "start-scan-2", "start-scan-3", "start-scan-4", "start-scan-5"], javascript: ["start-scan-1", "start-scan-2", "start-scan-3", "start-scan-4", "start-scan-5"], python: ["start-scan-1", "start-scan-2", "start-scan-3", "start-scan-4"], java: ["start-scan-1", "start-scan-2", "start-scan-3", "start-scan-4", "start-scan-5"] }),
  refs("compare-with-minimum", "Compare with minimum", { pseudocode: ["compare-with-minimum"], typescript: ["compare-1", "compare-2", "compare-3"], javascript: ["compare-1", "compare-2", "compare-3"], python: ["compare-1", "compare-2", "compare-3", "compare-4"], java: ["compare-1", "compare-2", "compare-3", "compare-4"] }),
  refs("update-minimum", "Update minimum", { pseudocode: ["update-minimum"], typescript: ["update-minimum"], javascript: ["update-minimum"], python: ["update-minimum"], java: ["update-minimum"] }),
  refs("finish-scan", "Finish scan", { pseudocode: ["start-scan"], typescript: ["finish-scan"], javascript: ["finish-scan"], python: ["start-scan-4"], java: ["finish-scan"] }),
  refs("check-placement", "Check placement", { pseudocode: ["check-placement"], typescript: ["check-placement"], javascript: ["check-placement"], python: ["check-placement"], java: ["check-placement"] }),
  refs("swap-minimum", "Swap minimum", { pseudocode: ["swap-minimum"], typescript: ["swap-1", "swap-2"], javascript: ["swap-1", "swap-2"], python: ["swap-1", "swap-2", "swap-3", "swap-4"], java: ["swap-1", "swap-2", "swap-3"] }),
  refs("mark-sorted-position", "Mark sorted position", { pseudocode: ["mark-sorted-position"], typescript: ["start-pass-2"], javascript: ["start-pass-2"], python: ["start-pass"], java: ["start-pass-2"] }),
  refs("return-result", "Return sorted result", { pseudocode: ["return-result"], typescript: ["return-result"], javascript: ["return-result"], python: ["return-result"], java: ["return-result"] }),
];

export const selectionSortSortingMetadata: SortingAlgorithmMetadata = {
  id: selectionSortMetadata.algorithmId,
  name: "Selection Sort",
  shortDescription: "Finds the smallest remaining value and places it next.",
  family: "SELECTION",
  stable: false,
  inPlace: true,
  adaptive: false,
  comparisonBased: true,
  complexity: selectionSortComplexity,
  commonUseCases: ["Teaching loop invariants", "Practicing candidate tracking", "Minimizing placement swaps"],
  majorWeaknesses: ["Quadratic comparisons in every case", "Generally unstable with direct swaps"],
  prerequisiteConcepts: ["arrays", "loops", "comparisons", "swapping", "loop invariants"],
};

function eventId(sequence: number): string {
  return createStableId("selection", sequence);
}

function source(semanticStepId: string, lineId: string, line: number, label: string) {
  return {
    semanticStepId,
    blockId: sourceBlockIds.pseudocode,
    lineId,
    line,
    label,
  };
}

function emit(events: AlgorithmEvent[], event: AlgorithmEventDraft): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as AlgorithmEvent);
}

function valueAt(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new Error("Unexpected missing value during deterministic selection sort.");
  }
  return value;
}

export function selectionSortTrace(input: Readonly<NumericArrayInput>): readonly AlgorithmEvent[] {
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
    phase: values.length <= 1 ? "complete" : "starting-pass",
    source: source("start-pass", "start-pass", 2, "Start pass structure"),
    education: {
      explanation: "Prepare to grow the sorted prefix from left to right.",
      reason: "Selection Sort places one smallest remaining value per pass.",
      concept: "sorted prefix invariant",
    },
  });

  for (let passIndex = 0; passIndex < values.length - 1; passIndex += 1) {
    emit(events, {
      type: "SET_VARIABLE",
      name: "passIndex",
      value: passIndex,
      source: source("start-pass", "start-pass", 2, "Track pass position"),
      education: {
        explanation: `Starting the next sorted position at index ${passIndex}.`,
        reason: "The algorithm will search the unsorted region for its smallest value.",
        concept: "loop invariant",
        variables: ["passIndex"],
      },
    });

    let minimumIndex = passIndex;
    emit(events, {
      type: "SET_VARIABLE",
      name: "minimumIndex",
      value: minimumIndex,
      source: source("initialize-minimum", "initialize-minimum", 3, "Initialize minimum"),
      education: {
        explanation: `Treat ${valueAt(values, minimumIndex)} as the current minimum.`,
        reason: "The first unsorted value is the best candidate until scanning proves otherwise.",
        concept: "candidate tracking",
        variables: ["minimumIndex"],
      },
    });

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "scanning-unsorted-region",
      source: source("start-scan", "start-scan", 4, "Start scanning"),
      education: {
        explanation: "Search the rest of the unsorted region.",
        reason: "A smaller value may appear later, so the scan cannot stop early.",
        concept: "complete scan",
      },
    });

    for (let scanIndex = passIndex + 1; scanIndex < values.length; scanIndex += 1) {
      const scanValue = valueAt(values, scanIndex);
      const minimumValue = valueAt(values, minimumIndex);
      emit(events, {
        type: "SET_VARIABLE",
        name: "scanIndex",
        value: scanIndex,
        source: source("start-scan", "start-scan", 4, "Advance scan"),
        education: {
          explanation: `Scan index ${scanIndex}.`,
          reason: "Every remaining value is checked against the remembered minimum.",
          concept: "nested scanning",
          variables: ["scanIndex"],
        },
      });
      emit(events, {
        type: "COMPARE_VALUES",
        indices: [minimumIndex, scanIndex],
        values: [minimumValue, scanValue],
        source: source("compare-with-minimum", "compare-with-minimum", 5, "Compare with current minimum"),
        education: {
          explanation: `${scanValue} is compared with the current minimum, ${minimumValue}.`,
          reason:
            scanValue < minimumValue
              ? `${scanValue} is smaller, so it becomes the new remembered minimum.`
              : `${scanValue} is not smaller, so the remembered minimum does not change.`,
          concept: "minimum candidate",
          complexity: { operation: "comparison", contribution: "one comparison against the remembered minimum" },
          prompt: "Predict whether the scanned value becomes the new minimum.",
        },
      });

      if (scanValue < minimumValue) {
        minimumIndex = scanIndex;
        emit(events, {
          type: "PHASE_CHANGED",
          phase: "updating-minimum",
          source: source("update-minimum", "update-minimum", 6, "New minimum found"),
          education: {
            explanation: "A new minimum was found.",
            reason: "The smaller scanned value becomes the candidate to place at the pass position.",
            concept: "candidate tracking",
          },
        });
        emit(events, {
          type: "SET_VARIABLE",
          name: "minimumIndex",
          value: minimumIndex,
          source: source("update-minimum", "update-minimum", 6, "Remember new minimum"),
          education: {
            explanation: `Index ${minimumIndex} is now the remembered minimum position.`,
            reason: `${scanValue} is the smallest value seen in this unsorted scan so far.`,
            concept: "minimum candidate",
            variables: ["minimumIndex"],
          },
        });
        emit(events, {
          type: "PHASE_CHANGED",
          phase: "scanning-unsorted-region",
          source: source("start-scan", "start-scan", 4, "Resume scanning"),
          education: {
            explanation: "Continue scanning after updating the candidate.",
            reason: "A still smaller value may appear later in the unsorted region.",
            concept: "complete scan",
          },
        });
      }
    }

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "placing-minimum",
      source: source("check-placement", "check-placement", 7, "Check placement"),
      education: {
        explanation: "The scan is finished; decide whether placement needs a swap.",
        reason: "If the minimum is already at the pass position, no writes are needed.",
        concept: "separate search from placement",
      },
    });

    if (minimumIndex !== passIndex) {
      const passValue = valueAt(values, passIndex);
      const minimumValue = valueAt(values, minimumIndex);
      values[passIndex] = minimumValue;
      values[minimumIndex] = passValue;
      emit(events, {
        type: "SWAP_VALUES",
        indices: [passIndex, minimumIndex],
        valuesBefore: [passValue, minimumValue],
        valuesAfter: [minimumValue, passValue],
        source: source("swap-minimum", "swap-minimum", 8, "Place minimum"),
        education: {
          explanation: `${minimumValue} is the smallest value in the unsorted region.`,
          reason: `It swaps with ${passValue} and enters its final position.`,
          concept: "placement swap",
          complexity: { operation: "swap", contribution: "one swap and two writes" },
        },
      });
    } else {
      emit(events, {
        type: "PHASE_CHANGED",
        phase: "placing-minimum",
        source: source("check-placement", "check-placement", 7, "No swap required"),
        education: {
          explanation: "The minimum is already in position.",
          reason: "The pass position already holds the smallest remaining value, so no swap occurs.",
          concept: "no-op placement",
        },
      });
    }

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "marking-sorted-position",
      source: source("mark-sorted-position", "mark-sorted-position", 9, "Grow sorted prefix"),
      education: {
        explanation: "The sorted prefix grows.",
        reason: "This position is now final and will not be scanned again.",
        concept: "sorted prefix invariant",
      },
    });
    emit(events, {
      type: "MARK_RANGE",
      start: 0,
      end: passIndex,
      label: "finalized prefix",
      source: source("mark-sorted-position", "mark-sorted-position", 9, "Mark sorted prefix"),
      education: {
        explanation: `Positions 0 through ${passIndex} contain the smallest ${passIndex + 1} value${passIndex === 0 ? "" : "s"} in final order.`,
        reason: "After each pass, the smallest value remaining in the unsorted region is placed at the next position in the sorted prefix.",
        concept: "loop invariant",
      },
    });
  }

  if (values.length > 0) {
    emit(events, {
      type: "MARK_RANGE",
      start: 0,
      end: values.length - 1,
      label: "finalized prefix",
      source: source("mark-sorted-position", "mark-sorted-position", 9, "Mark entire array finalized"),
      education: {
        explanation: "All positions are now final.",
        reason: "Once every earlier position holds its smallest remaining value, the last value is also fixed.",
        concept: "termination",
      },
    });
  }

  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: [...values],
    source: source("return-result", "return-result", 10, "Return sorted result"),
    education: {
      explanation: "Sorting complete.",
      reason: "The sorted prefix covers the full array.",
      concept: "termination",
    },
  });

  return events;
}

export function createSelectionSortExecutionTrace(
  input: readonly number[] | Readonly<NumericArrayInput>,
): AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot> {
  const inputValues: readonly number[] = Array.isArray(input)
    ? input
    : (input as Readonly<NumericArrayInput>).values;
  const normalizedInput: NumericArrayInput = { values: [...inputValues] };
  const initialSnapshot = createArraySnapshot(normalizedInput.values);
  const events = selectionSortTrace(normalizedInput);
  const finalSnapshot = events.reduce(arraySnapshotReducer, initialSnapshot);
  const completion = events.at(-1);
  const result = completion?.type === "EXECUTION_COMPLETED" ? completion.result : finalSnapshot.values;

  validateTrace(initialSnapshot, events, finalSnapshot, arraySnapshotReducer);

  return {
    executionId: `selection-sort:${normalizedInput.values.join(",")}`,
    algorithmId: selectionSortMetadata.algorithmId,
    algorithmVersion: selectionSortMetadata.algorithmVersion,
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

export const selectionSortDefinition: AlgorithmDefinition<
  NumericArrayInput,
  readonly number[],
  AlgorithmEvent,
  ArrayAlgorithmSnapshot
> = {
  id: selectionSortMetadata.algorithmId,
  version: selectionSortMetadata.algorithmVersion,
  category: "sorting",
  name: selectionSortSortingMetadata.name,
  description: selectionSortSortingMetadata.shortDescription,
  input: {
    defaultInput: defaultSortingInput,
    validate: validateNumericArrayInput,
  },
  execute: createSelectionSortExecutionTrace,
  reducer: arraySnapshotReducer,
  createInitialSnapshot: (input) => createArraySnapshot(input.values),
  metadata: {
    concepts: selectionSortSortingMetadata.prerequisiteConcepts,
    complexity: selectionSortComplexity,
    sourceBlocks: selectionSortSourceBlocks,
    semanticSourceMap: selectionSortSemanticSourceMap,
  },
};

export const selectionSortLesson: AlgorithmLesson = {
  id: "selection-sort-lesson",
  algorithmId: selectionSortMetadata.algorithmId,
  title: "Selection Sort",
  summary: "Find the smallest remaining value and place it next.",
  learningObjectives: [
    "Trace the current pass position, scan index, and remembered minimum.",
    "Explain why the sorted prefix grows from the left.",
    "Compare Selection Sort's fixed comparisons with its low swap count.",
  ],
  prerequisites: ["arrays", "loops", "comparisons", "swapping"],
  intuition: {
    title: "The big idea",
    body: [
      "Instead of repeatedly moving values through adjacent swaps, Selection Sort searches the unsorted region for its smallest value and places it directly into the next sorted position.",
    ],
  },
  mechanics: {
    title: "How each pass works",
    body: [
      "Choose the first unsorted position and treat it as the current minimum.",
      "Scan every later value, remembering any smaller value as the new minimum.",
      "After the scan, swap the smallest value into the pass position only if it is not already there.",
      "After each pass, the smallest value remaining in the unsorted region is placed at the next position in the sorted prefix.",
    ],
  },
  interviewReasoning: {
    title: "Interview reasoning",
    body: [
      "Selection Sort demonstrates maintaining a candidate, using a loop invariant, nested scanning, minimizing swaps, and separating search from placement.",
    ],
  },
  sourceBlocks: selectionSortSourceBlocks,
  sourceMap: selectionSortSemanticSourceMap,
  complexity: {
    summary: "Selection Sort performs a fixed triangular number of comparisons and at most one placement swap per pass.",
    ...selectionSortComplexity,
  },
  commonMistakes: [
    { id: "reset-minimum", title: "Resetting minimumIndex incorrectly", correction: "Set `minimumIndex = passIndex` once at the start of each pass." },
    { id: "wrong-scan-start", title: "Starting the scan at the wrong index", correction: "Begin at `passIndex + 1` because the pass value is already the initial candidate." },
    { id: "wrong-comparison", title: "Comparing against passIndex", correction: "Compare scanned values against the current `minimumIndex`." },
    { id: "swap-on-update", title: "Swapping during every minimum update", correction: "Remember the candidate during the scan, then place it once after the scan." },
    { id: "unneeded-swap", title: "Swapping when already positioned", correction: "Skip the swap when `minimumIndex === passIndex`." },
    { id: "wrong-region", title: "Marking the wrong sorted region", correction: "Selection Sort grows a sorted prefix, not a sorted suffix." },
    { id: "best-case", title: "Claiming an O(n) best case", correction: "Even sorted input still requires scanning each remaining region." },
    { id: "mutating-input", title: "Mutating readonly caller input", correction: "Copy caller input before sorting." },
  ],
  predictions: [
    {
      id: "initial-minimum",
      prompt: "Which value will be treated as the initial minimum for this pass?",
      trigger: { type: "BEFORE_EVENT_TYPE", eventType: "SET_VARIABLE", occurrence: 2 },
      options: [
        { id: "value-0-8", label: "8" },
        { id: "value-1-3", label: "3" },
      ],
      correctOptionId: "value-0-8",
      explanation: "The first unsorted value becomes the initial minimum candidate.",
      concept: "candidate initialization",
    },
  ],
  reviewQuestions: [
    {
      id: "why-keep-scanning",
      prompt: "Why does Selection Sort keep scanning after it finds a smaller value?",
      answer: "A still smaller value may appear later in the unsorted region.",
    },
  ],
};
