import {
  arraySnapshotReducer,
  produceSnapshots,
  type AlgorithmEvent,
  type AlgorithmExecutionTrace,
  type ArrayAlgorithmSnapshot,
} from "@alp/algorithm-engine";
import type { NumericArrayInput } from "./input";
import {
  generateMergeSortPredictionQuestions,
  type MergeSortSnapshot,
} from "../reference/merge-sort";
import {
  generateQuickSortPredictionQuestions,
  type QuickSortSnapshot,
} from "../reference/quick-sort";

export type PredictionQuestionType =
  | "NEXT_COMPARISON"
  | "SWAP_DECISION"
  | "FINALIZED_VALUE"
  | "SORTED_REGION"
  | "PASS_CONTINUATION"
  | "EARLY_EXIT"
  | "STATE_REASONING"
  | "INITIAL_MINIMUM"
  | "MINIMUM_UPDATE"
  | "REMEMBERED_MINIMUM"
  | "PASS_PLACEMENT"
  | "KEY_SELECTION"
  | "SHIFT_DECISION"
  | "INSERTION_POSITION"
  | "SHIFT_COUNT"
  | "PREFIX_STATE"
  | "ADAPTIVENESS";

export type PredictionCheckpointPosition = "beginning" | "middle-a" | "middle-b" | "ending";

export type PredictionQuestion = {
  id: string;
  type: PredictionQuestionType;
  checkpointPosition: PredictionCheckpointPosition;
  prompt: string;
  triggerSequence: number;
  options: readonly {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
  explanation: string;
};

export type PredictionCheckpoint = {
  id: string;
  position: PredictionCheckpointPosition;
  eventSequence: number;
  question: PredictionQuestion;
};

export type PredictionEvaluation = {
  correct: boolean;
  message: string;
};

function uniqueOptions(options: readonly { id: string; label: string }[]) {
  const seen = new Set<string>();
  return options.filter((option) => {
    const key = `${option.id}:${option.label}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function pairLabel(values: readonly number[], left: number, right: number): string {
  return `${values[left] ?? "?"} and ${values[right] ?? "?"}`;
}

function optionId(prefix: string, index: number, value: number): string {
  return `${prefix}-${index}-${String(value).replace("-", "negative-")}`;
}

function regionFor(sequence: number, totalEvents: number): PredictionCheckpointPosition {
  const progress = totalEvents <= 1 ? 0 : sequence / (totalEvents - 1);
  if (progress <= 0.2) return "beginning";
  if (progress <= 0.5) return "middle-a";
  if (progress <= 0.8) return "middle-b";
  return "ending";
}

function buildAdjacentOptions(values: readonly number[], correctLeft: number, correctRight: number) {
  const candidates = values.slice(0, -1).map((_, index) => ({
    id: `pair-${index}-${index + 1}`,
    label: pairLabel(values, index, index + 1),
  }));
  const correct = {
    id: `pair-${correctLeft}-${correctRight}`,
    label: pairLabel(values, correctLeft, correctRight),
  };
  return uniqueOptions([correct, ...candidates]).slice(0, 4);
}

function buildValueOptions(values: readonly number[], correctIndex: number) {
  const correctValue = values[correctIndex] ?? values.at(-1) ?? 0;
  const candidates = values.map((value, index) => ({
    id: optionId("value", index, value),
    label: String(value),
  }));
  return uniqueOptions([{ id: optionId("value", correctIndex, correctValue), label: String(correctValue) }, ...candidates])
    .slice(0, 4);
}

function withCheckpoint(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  position: PredictionCheckpointPosition,
  question: Omit<PredictionQuestion, "id" | "checkpointPosition">,
): PredictionCheckpoint {
  const id = `${trace.executionId}:${position}:${question.type.toLowerCase()}:${question.triggerSequence}`;
  const fullQuestion: PredictionQuestion = {
    ...question,
    id,
    checkpointPosition: position,
  };
  return {
    id,
    position,
    eventSequence: question.triggerSequence,
    question: fullQuestion,
  };
}

function comparisonQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "COMPARE_VALUES" }>,
  snapshot: ArrayAlgorithmSnapshot,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "NEXT_COMPARISON",
    prompt: "Which pair will be compared next?",
    triggerSequence: event.sequence,
    options: buildAdjacentOptions(snapshot.values, event.indices[0], event.indices[1]),
    correctOptionId: `pair-${event.indices[0]}-${event.indices[1]}`,
    explanation: `Bubble sort compares neighboring values, so the next pair is ${event.values[0]} and ${event.values[1]}.`,
  });
}

function swapQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "COMPARE_VALUES" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const [leftValue, rightValue] = event.values;
  return withCheckpoint(trace, position, {
    type: "SWAP_DECISION",
    prompt: `Will ${leftValue} and ${rightValue} swap?`,
    triggerSequence: event.sequence,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    correctOptionId: leftValue > rightValue ? "yes" : "no",
    explanation:
      leftValue > rightValue
        ? `${leftValue} is greater than ${rightValue}, so the adjacent pair swaps.`
        : `${leftValue} is not greater than ${rightValue}, so the pair stays in place.`,
  });
}

function finalizedValueQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "MARK_RANGE" }>,
  snapshot: ArrayAlgorithmSnapshot,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const finalizedValue = snapshot.values[event.start] ?? snapshot.values.at(-1) ?? 0;
  return withCheckpoint(trace, position, {
    type: "FINALIZED_VALUE",
    prompt: "Which value will reach its final position after this pass?",
    triggerSequence: event.sequence,
    options: buildValueOptions(snapshot.values, event.start),
    correctOptionId: optionId("value", event.start, finalizedValue),
    explanation: `${finalizedValue} has reached the right edge of the unsorted region, so it is finalized for this pass.`,
  });
}

function sortedRegionQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "MARK_RANGE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "SORTED_REGION",
    prompt: "Which part of the array will be finalized next?",
    triggerSequence: event.sequence,
    options: [
      { id: "right-suffix", label: "The right-side suffix" },
      { id: "left-prefix", label: "The left-side prefix" },
      { id: "middle-only", label: "Only the middle values" },
    ],
    correctOptionId: "right-suffix",
    explanation: `Bubble sort finalizes positions ${event.start} through ${event.end} because larger values drift right.`,
  });
}

function earlyExitQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "PHASE_CHANGED" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "EARLY_EXIT",
    prompt: "Can the algorithm stop after this pass?",
    triggerSequence: event.sequence,
    options: [
      { id: "yes-no-swaps", label: "Yes, no swaps occurred" },
      { id: "no-more-values", label: "No, every value must be compared again" },
      { id: "only-largest", label: "Only if the largest value is first" },
    ],
    correctOptionId: "yes-no-swaps",
    explanation: "A full pass with no swaps proves there are no adjacent inversions left.",
  });
}

function passContinuationQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "MARK_RANGE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const nextEarlyExit = trace.events.find(
    (candidate) =>
      candidate.sequence > event.sequence &&
      candidate.type === "PHASE_CHANGED" &&
      candidate.phase === "early-exit",
  );
  const moreUnsortedValuesRemain = event.start > 1;
  const anotherPassRequired = moreUnsortedValuesRemain && nextEarlyExit?.sequence !== event.sequence + 1;
  return withCheckpoint(trace, position, {
    type: "PASS_CONTINUATION",
    prompt: "Will another pass be required?",
    triggerSequence: event.sequence,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    correctOptionId: anotherPassRequired ? "yes" : "no",
    explanation: anotherPassRequired
      ? "The unsorted prefix still has work left, so Bubble Sort needs another pass."
      : "The next state proves the remaining prefix is sorted, so no further pass is needed.",
  });
}

function stateReasoningQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "MARK_RANGE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "STATE_REASONING",
    prompt: "Why does the unsorted boundary shrink after this pass?",
    triggerSequence: event.sequence,
    options: [
      { id: "largest-finalized", label: "The largest remaining value reached the right boundary" },
      { id: "first-compared", label: "The first pair was compared" },
      { id: "values-copied", label: "The input values were copied" },
    ],
    correctOptionId: "largest-finalized",
    explanation: "After each pass, the largest value in the unsorted prefix has bubbled into its final place.",
  });
}

function rankForPosition(question: PredictionQuestion, position: PredictionCheckpointPosition): number {
  if (question.id.includes("insertion-sort")) {
    const insertionPreferences: Record<PredictionCheckpointPosition, readonly PredictionQuestionType[]> = {
      beginning: ["KEY_SELECTION", "SHIFT_DECISION", "NEXT_COMPARISON"],
      "middle-a": ["SHIFT_DECISION", "SHIFT_COUNT", "INSERTION_POSITION"],
      "middle-b": ["INSERTION_POSITION", "PREFIX_STATE", "SHIFT_COUNT"],
      ending: ["ADAPTIVENESS", "PREFIX_STATE", "INSERTION_POSITION"],
    };
    const insertionIndex = insertionPreferences[position].indexOf(question.type);
    return insertionIndex === -1 ? 99 : insertionIndex;
  }
  if (question.id.includes("selection-sort")) {
    const selectionPreferences: Record<PredictionCheckpointPosition, readonly PredictionQuestionType[]> = {
      beginning: ["INITIAL_MINIMUM", "MINIMUM_UPDATE", "NEXT_COMPARISON"],
      "middle-a": ["MINIMUM_UPDATE", "REMEMBERED_MINIMUM", "STATE_REASONING"],
      "middle-b": ["PASS_PLACEMENT", "SWAP_DECISION", "SORTED_REGION"],
      ending: ["SWAP_DECISION", "SORTED_REGION", "PASS_PLACEMENT", "STATE_REASONING"],
    };
    const selectionIndex = selectionPreferences[position].indexOf(question.type);
    return selectionIndex === -1 ? 99 : selectionIndex;
  }
  const preferences: Record<PredictionCheckpointPosition, readonly PredictionQuestionType[]> = {
    beginning: ["NEXT_COMPARISON", "SWAP_DECISION"],
    "middle-a": ["SWAP_DECISION", "NEXT_COMPARISON", "FINALIZED_VALUE"],
    "middle-b": ["FINALIZED_VALUE", "SORTED_REGION", "STATE_REASONING", "SWAP_DECISION"],
    ending: ["EARLY_EXIT", "PASS_CONTINUATION", "STATE_REASONING", "SORTED_REGION", "FINALIZED_VALUE"],
  };
  const index = preferences[position].indexOf(question.type);
  return index === -1 ? 99 : index;
}

function insertionKeySelectionQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "READ_VALUE" }>,
  snapshot: ArrayAlgorithmSnapshot,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "KEY_SELECTION",
    prompt: "Which value becomes the next key?",
    triggerSequence: event.sequence,
    options: buildValueOptions(snapshot.values, event.index),
    correctOptionId: optionId("value", event.index, event.value),
    explanation: `${event.value} is saved as the key before larger sorted-prefix values may shift right.`,
  });
}

function insertionShiftDecisionQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "COMPARE_VALUES" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const [comparedValue, key] = event.values;
  return withCheckpoint(trace, position, {
    type: "SHIFT_DECISION",
    prompt: "Will the compared value shift right?",
    triggerSequence: event.sequence,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    correctOptionId: comparedValue > key ? "yes" : "no",
    explanation:
      comparedValue > key
        ? `${comparedValue} is greater than ${key}, so it shifts right.`
        : `${comparedValue} is not greater than ${key}, so the key belongs after it.`,
  });
}

function insertionPositionQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "SET_VARIABLE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const insertionIndex = typeof event.value === "number" ? event.value : 0;
  return withCheckpoint(trace, position, {
    type: "INSERTION_POSITION",
    prompt: "Where will the key be inserted?",
    triggerSequence: event.sequence,
    options: [
      { id: `index-${insertionIndex}`, label: `Index ${insertionIndex}` },
      { id: `index-${Math.max(0, insertionIndex - 1)}`, label: `Index ${Math.max(0, insertionIndex - 1)}` },
      { id: `index-${insertionIndex + 1}`, label: `Index ${insertionIndex + 1}` },
    ],
    correctOptionId: `index-${insertionIndex}`,
    explanation: `The key is inserted at index ${insertionIndex}, the opening just after the scan stopped.`,
  });
}

function insertionPrefixQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "MARK_RANGE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "PREFIX_STATE",
    prompt: "Which part of the array will be sorted after this pass?",
    triggerSequence: event.sequence,
    options: [
      { id: `prefix-${event.end}`, label: `Indices 0 through ${event.end}` },
      { id: "right-suffix", label: "The right-side suffix" },
      { id: `single-${event.end}`, label: `Only index ${event.end}` },
    ],
    correctOptionId: `prefix-${event.end}`,
    explanation: `After this pass, indices 0 through ${event.end} form the sorted prefix.`,
  });
}

function insertionAdaptivenessQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "PHASE_CHANGED" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "ADAPTIVENESS",
    prompt: "Why does this pass require no shifts?",
    triggerSequence: event.sequence,
    options: [
      { id: "already-positioned", label: "The preceding value is not greater than the key" },
      { id: "always-one-swap", label: "Insertion Sort always performs one swap" },
      { id: "minimum-at-front", label: "The minimum value is already first" },
    ],
    correctOptionId: "already-positioned",
    explanation: "When the preceding value is not greater than the key, the key is already in the right position.",
  });
}

function insertionShiftCountQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "READ_VALUE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const key = event.value;
  let shiftCount = 0;
  for (let index = event.index - 1; index >= 0; index -= 1) {
    const value = trace.events
      .slice(0, event.sequence)
      .reduce(arraySnapshotReducer, trace.initialSnapshot)
      .values[index];
    if (value === undefined || value <= key) break;
    shiftCount += 1;
  }
  return withCheckpoint(trace, position, {
    type: "SHIFT_COUNT",
    prompt: "How many values must shift before this key can be placed?",
    triggerSequence: event.sequence,
    options: [
      { id: `shifts-${shiftCount}`, label: String(shiftCount) },
      { id: `shifts-${shiftCount + 1}`, label: String(shiftCount + 1) },
      { id: `shifts-${Math.max(0, shiftCount - 1)}`, label: String(Math.max(0, shiftCount - 1)) },
    ],
    correctOptionId: `shifts-${shiftCount}`,
    explanation: `${shiftCount} larger sorted-prefix value${shiftCount === 1 ? "" : "s"} must shift before the key is placed.`,
  });
}

function generateInsertionSortPredictionCheckpoints(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
): readonly PredictionCheckpoint[] {
  const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, arraySnapshotReducer);
  const candidates: PredictionCheckpoint[] = [];

  for (const event of trace.events) {
    const position = regionFor(event.sequence, trace.events.length);
    const snapshot = snapshots[event.sequence] ?? trace.initialSnapshot;
    if (event.type === "READ_VALUE" && event.variable === "keyValue") {
      candidates.push(insertionKeySelectionQuestion(trace, event, snapshot, position));
      candidates.push(insertionShiftCountQuestion(trace, event, position));
    }
    if (event.type === "COMPARE_VALUES") {
      candidates.push(insertionShiftDecisionQuestion(trace, event, position));
    }
    if (event.type === "SET_VARIABLE" && event.name === "insertionIndex") {
      candidates.push(insertionPositionQuestion(trace, event, position));
    }
    if (event.type === "MARK_RANGE" && event.label === "sorted prefix" && event.end > 0) {
      candidates.push(insertionPrefixQuestion(trace, event, position));
    }
    if (event.type === "PHASE_CHANGED" && event.education?.concept === "adaptive no-shift pass") {
      candidates.push(insertionAdaptivenessQuestion(trace, event, position));
    }
  }

  const positions = ["beginning", "middle-a", "middle-b", "ending"] as const;
  const selected: PredictionCheckpoint[] = [];
  const usedSequences = new Set<number>();
  const usedTypes = new Set<PredictionQuestionType>();

  for (const position of positions) {
    const exactCandidates = candidates.filter((candidate) => candidate.position === position);
    const selectedCandidate =
      selectForPosition(exactCandidates, position, usedSequences, usedTypes) ??
      selectForPosition(candidates, position, usedSequences, usedTypes);
    if (selectedCandidate) {
      selected.push(selectedCandidate);
      usedSequences.add(selectedCandidate.eventSequence);
      usedTypes.add(selectedCandidate.question.type);
    }
  }

  return selected
    .filter((checkpoint) =>
      checkpoint.question.options.some((option) => option.id === checkpoint.question.correctOptionId),
    )
    .sort((left, right) => left.eventSequence - right.eventSequence);
}

function nearestVariableValue(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  sequence: number,
  name: string,
): number | null {
  const event = trace.events
    .slice(0, sequence + 1)
    .reverse()
    .find((candidate) => candidate.type === "SET_VARIABLE" && candidate.name === name);
  return event?.type === "SET_VARIABLE" && typeof event.value === "number" ? event.value : null;
}

function selectionInitialMinimumQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "SET_VARIABLE" }>,
  snapshot: ArrayAlgorithmSnapshot,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const index = typeof event.value === "number" ? event.value : 0;
  const value = snapshot.values[index] ?? trace.input.values[index] ?? 0;
  return withCheckpoint(trace, position, {
    type: "INITIAL_MINIMUM",
    prompt: "Which value will be treated as the initial minimum for this pass?",
    triggerSequence: event.sequence,
    options: buildValueOptions(snapshot.values, index),
    correctOptionId: optionId("value", index, value),
    explanation: "Selection Sort begins each pass by treating the first unsorted value as the current minimum.",
  });
}

function selectionMinimumUpdateQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "COMPARE_VALUES" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const [minimumValue, scanValue] = event.values;
  return withCheckpoint(trace, position, {
    type: "MINIMUM_UPDATE",
    prompt: "Will the scanned value become the new minimum?",
    triggerSequence: event.sequence,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    correctOptionId: scanValue < minimumValue ? "yes" : "no",
    explanation:
      scanValue < minimumValue
        ? `${scanValue} is smaller than ${minimumValue}, so the remembered minimum changes.`
        : `${scanValue} is not smaller than ${minimumValue}, so the current minimum remains.`,
  });
}

function selectionRememberedMinimumQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "COMPARE_VALUES" }>,
  snapshot: ArrayAlgorithmSnapshot,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const minimumIndex = event.indices[0];
  const minimumValue = snapshot.values[minimumIndex] ?? event.values[0];
  return withCheckpoint(trace, position, {
    type: "REMEMBERED_MINIMUM",
    prompt: "Which value is currently remembered as the smallest?",
    triggerSequence: event.sequence,
    options: buildValueOptions(snapshot.values, minimumIndex),
    correctOptionId: optionId("value", minimumIndex, minimumValue),
    explanation: `${minimumValue} is the smallest value seen so far in this pass.`,
  });
}

function selectionPlacementQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "PHASE_CHANGED" }>,
  snapshot: ArrayAlgorithmSnapshot,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const minimumIndex = nearestVariableValue(trace, event.sequence, "minimumIndex") ?? 0;
  const minimumValue = snapshot.values[minimumIndex] ?? 0;
  return withCheckpoint(trace, position, {
    type: "PASS_PLACEMENT",
    prompt: "Which value will be placed at the next sorted position?",
    triggerSequence: event.sequence,
    options: buildValueOptions(snapshot.values, minimumIndex),
    correctOptionId: optionId("value", minimumIndex, minimumValue),
    explanation: `${minimumValue} is the remembered minimum, so it is placed at the current pass position.`,
  });
}

function selectionSwapRequiredQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "PHASE_CHANGED" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  const passIndex = nearestVariableValue(trace, event.sequence, "passIndex");
  const minimumIndex = nearestVariableValue(trace, event.sequence, "minimumIndex");
  const required = passIndex !== null && minimumIndex !== null && passIndex !== minimumIndex;
  return withCheckpoint(trace, position, {
    type: "SWAP_DECISION",
    prompt: "Will a swap be required at the end of this pass?",
    triggerSequence: event.sequence,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    correctOptionId: required ? "yes" : "no",
    explanation: required
      ? "The remembered minimum is not at the pass position, so Selection Sort swaps once."
      : "The minimum is already at the pass position, so no swap is required.",
  });
}

function selectionSortedPrefixQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "MARK_RANGE" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "SORTED_REGION",
    prompt: "Which position becomes final after this pass?",
    triggerSequence: event.sequence,
    options: [
      { id: `index-${event.end}`, label: `Index ${event.end}` },
      { id: `index-${Math.max(0, event.end + 1)}`, label: `Index ${Math.max(0, event.end + 1)}` },
      { id: "right-edge", label: "The rightmost position" },
    ],
    correctOptionId: `index-${event.end}`,
    explanation: `Index ${event.end} joins the sorted prefix after this pass.`,
  });
}

function selectionReasoningQuestion(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  event: Extract<AlgorithmEvent, { type: "PHASE_CHANGED" }>,
  position: PredictionCheckpointPosition,
): PredictionCheckpoint {
  return withCheckpoint(trace, position, {
    type: "STATE_REASONING",
    prompt: "Why is the algorithm still scanning after finding a smaller value?",
    triggerSequence: event.sequence,
    options: [
      { id: "smaller-later", label: "A still smaller value may appear later in the unsorted region" },
      { id: "adjacent-only", label: "It must swap through adjacent positions" },
      { id: "early-exit", label: "It is checking whether it can stop early" },
    ],
    correctOptionId: "smaller-later",
    explanation: "A still smaller value may appear later in the unsorted region.",
  });
}

function generateSelectionSortPredictionCheckpoints(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
): readonly PredictionCheckpoint[] {
  const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, arraySnapshotReducer);
  const candidates: PredictionCheckpoint[] = [];
  const initializedPasses = new Set<number>();

  for (const event of trace.events) {
    const position = regionFor(event.sequence, trace.events.length);
    const snapshot = snapshots[event.sequence] ?? trace.initialSnapshot;
    if (event.type === "SET_VARIABLE" && event.name === "minimumIndex" && typeof event.value === "number") {
      const passIndex = nearestVariableValue(trace, event.sequence, "passIndex");
      if (passIndex === event.value && !initializedPasses.has(event.value)) {
        initializedPasses.add(event.value);
        candidates.push(selectionInitialMinimumQuestion(trace, event, snapshot, position));
      }
    }
    if (event.type === "COMPARE_VALUES") {
      candidates.push(selectionMinimumUpdateQuestion(trace, event, position));
      candidates.push(selectionRememberedMinimumQuestion(trace, event, snapshot, position));
    }
    if (event.type === "PHASE_CHANGED" && event.phase === "placing-minimum") {
      candidates.push(selectionPlacementQuestion(trace, event, snapshot, position));
      candidates.push(selectionSwapRequiredQuestion(trace, event, position));
    }
    if (event.type === "PHASE_CHANGED" && event.phase === "updating-minimum") {
      candidates.push(selectionReasoningQuestion(trace, event, position));
    }
    if (event.type === "MARK_RANGE" && event.label === "finalized prefix" && event.end < trace.input.values.length - 1) {
      candidates.push(selectionSortedPrefixQuestion(trace, event, position));
    }
  }

  const positions = ["beginning", "middle-a", "middle-b", "ending"] as const;
  const selected: PredictionCheckpoint[] = [];
  const usedSequences = new Set<number>();
  const usedTypes = new Set<PredictionQuestionType>();

  for (const position of positions) {
    const exactCandidates = candidates.filter((candidate) => candidate.position === position);
    const selectedCandidate =
      selectForPosition(exactCandidates, position, usedSequences, usedTypes) ??
      selectForPosition(candidates, position, usedSequences, usedTypes);
    if (selectedCandidate) {
      selected.push(selectedCandidate);
      usedSequences.add(selectedCandidate.eventSequence);
      usedTypes.add(selectedCandidate.question.type);
    }
  }

  return selected
    .filter((checkpoint) =>
      checkpoint.question.options.some((option) => option.id === checkpoint.question.correctOptionId),
    )
    .sort((left, right) => left.eventSequence - right.eventSequence);
}

function selectForPosition(
  candidates: readonly PredictionCheckpoint[],
  position: PredictionCheckpointPosition,
  usedSequences: ReadonlySet<number>,
  usedTypes: ReadonlySet<PredictionQuestionType>,
): PredictionCheckpoint | null {
  const sorted = [...candidates]
    .filter((candidate) => !usedSequences.has(candidate.eventSequence))
    .sort((left, right) => {
      const leftVarietyPenalty = usedTypes.has(left.question.type) ? 10 : 0;
      const rightVarietyPenalty = usedTypes.has(right.question.type) ? 10 : 0;
      return (
        rankForPosition(left.question, position) + leftVarietyPenalty -
          (rankForPosition(right.question, position) + rightVarietyPenalty) ||
        left.eventSequence - right.eventSequence
      );
    });
  return sorted[0] ?? null;
}

export function generatePredictionCheckpoints(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
): readonly PredictionCheckpoint[] {
  if (trace.algorithmId === "merge-sort") {
    return generateMergeSortPredictionQuestions(
      trace as unknown as AlgorithmExecutionTrace<NumericArrayInput, readonly number[], MergeSortSnapshot>,
    ).map((question) => ({
      id: question.id,
      position: question.checkpointPosition,
      eventSequence: question.triggerSequence,
      question,
    }));
  }
  if (trace.algorithmId === "quick-sort") {
    return generateQuickSortPredictionQuestions(
      trace as unknown as AlgorithmExecutionTrace<NumericArrayInput, readonly number[], QuickSortSnapshot>,
    ).map((question) => ({
      id: question.id,
      position: question.checkpointPosition,
      eventSequence: question.triggerSequence,
      question,
    }));
  }
  if (trace.algorithmId === "insertion-sort") {
    return generateInsertionSortPredictionCheckpoints(trace);
  }
  if (trace.algorithmId === "selection-sort") {
    return generateSelectionSortPredictionCheckpoints(trace);
  }
  const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, arraySnapshotReducer);
  const candidates: PredictionCheckpoint[] = [];

  for (const event of trace.events) {
    const position = regionFor(event.sequence, trace.events.length);
    const snapshot = snapshots[event.sequence] ?? trace.initialSnapshot;
    if (event.type === "COMPARE_VALUES") {
      candidates.push(comparisonQuestion(trace, event, snapshot, position));
      candidates.push(swapQuestion(trace, event, position));
    }
    if (event.type === "MARK_RANGE" && event.label === "finalized suffix") {
      candidates.push(finalizedValueQuestion(trace, event, snapshot, position));
      candidates.push(sortedRegionQuestion(trace, event, position));
      candidates.push(passContinuationQuestion(trace, event, position));
      candidates.push(stateReasoningQuestion(trace, event, position));
    }
    if (event.type === "PHASE_CHANGED" && event.phase === "early-exit") {
      candidates.push(earlyExitQuestion(trace, event, position));
    }
  }

  const positions = ["beginning", "middle-a", "middle-b", "ending"] as const;
  const selected: PredictionCheckpoint[] = [];
  const usedSequences = new Set<number>();
  const usedTypes = new Set<PredictionQuestionType>();

  for (const position of positions) {
    const exactCandidates = candidates.filter((candidate) => candidate.position === position);
    const selectedCandidate =
      selectForPosition(exactCandidates, position, usedSequences, usedTypes) ??
      selectForPosition(candidates, position, usedSequences, usedTypes);
    if (selectedCandidate) {
      selected.push(selectedCandidate);
      usedSequences.add(selectedCandidate.eventSequence);
      usedTypes.add(selectedCandidate.question.type);
    }
  }

  return selected
    .filter((checkpoint) =>
      checkpoint.question.options.some((option) => option.id === checkpoint.question.correctOptionId),
    )
    .sort((left, right) => left.eventSequence - right.eventSequence);
}

export function generatePredictionQuestions(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
): readonly PredictionQuestion[] {
  return generatePredictionCheckpoints(trace).map((checkpoint) => checkpoint.question);
}

export function evaluatePredictionAnswer(
  question: PredictionQuestion,
  selectedOptionId: string,
): PredictionEvaluation {
  const correct = selectedOptionId === question.correctOptionId;
  return {
    correct,
    message: correct ? `Correct. ${question.explanation}` : `Not quite. ${question.explanation}`,
  };
}
