import type { AlgorithmEvent, AlgorithmExecutionTrace, SnapshotReducer } from "@alp/algorithm-engine";
import { createStableId } from "@alp/shared";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "../sorting/source";
import type { PredictionQuestion } from "../sorting/prediction-runtime";

export type HeapKind = "max" | "min";
export type HeapOperation = "build" | "insert" | "peek" | "remove-root";
export type HeapValidityState = "raw" | "valid" | "invalid" | "building";

export type HeapInput = {
  values: readonly number[];
  kind: HeapKind;
};

export type HeapOperationInput =
  | (HeapInput & { operation: "build" | "peek" | "remove-root" })
  | (HeapInput & { operation: "insert"; value: number });

export type HeapState = {
  values: readonly number[];
  size: number;
  kind: HeapKind;
  validity: HeapValidityState;
};

export type HeapViolation = {
  parentIndex: number;
  childIndex: number;
  parentValue: number;
  childValue: number;
};

export type HeapValidationResult = {
  valid: boolean;
  violations: readonly HeapViolation[];
};

export type HeapOperationCounters = {
  comparisons: number;
  swaps: number;
  arrayWrites: number;
  siftUpLevels: number;
  siftDownLevels: number;
  nodesHeapified: number;
  maximumSiftDepth: number;
  traceSteps: number;
};

export type HeapSnapshot = {
  values: readonly number[];
  heapSize: number;
  kind: HeapKind;
  validity: HeapValidityState;
  operation: HeapOperation;
  activeIndex: number | null;
  parentIndex: number | null;
  leftChildIndex: number | null;
  rightChildIndex: number | null;
  selectedChildIndex: number | null;
  comparedIndices: readonly number[];
  recentlySwappedIndices: readonly number[];
  insertedIndex: number | null;
  removedValue: number | null;
  peekedValue: number | null;
  phase: string;
  counters: HeapOperationCounters;
  status: "idle" | "running" | "completed";
};

type HeapEvent = AlgorithmEvent;
type HeapEventDraft = HeapEvent extends infer TEvent
  ? TEvent extends HeapEvent
    ? Omit<TEvent, "id" | "sequence">
    : never
  : never;

export const heapInputLimits = {
  minimumLength: 0,
  maximumLength: 15,
} as const;

export const defaultHeapInput: HeapInput = {
  values: [4, 10, 3, 5, 1, 8, 2],
  kind: "max",
};

export const heapPresets: readonly { id: string; label: string; input: HeapInput; explanation: string }[] = [
  {
    id: "valid-max",
    label: "Valid max heap",
    input: { values: [10, 5, 8, 4, 1, 3, 2], kind: "max" },
    explanation: "Every parent is greater than or equal to its children.",
  },
  {
    id: "valid-min",
    label: "Valid min heap",
    input: { values: [1, 4, 2, 10, 5, 8, 3], kind: "min" },
    explanation: "Every parent is less than or equal to its children.",
  },
  {
    id: "unordered",
    label: "Unordered values",
    input: defaultHeapInput,
    explanation: "Build heap will transform these raw values into a valid heap.",
  },
  {
    id: "duplicates",
    label: "Duplicates",
    input: { values: [5, 3, 5, 2, 5, 1, 4], kind: "max" },
    explanation: "Equal values are allowed because heap order permits equality.",
  },
  {
    id: "negative-values",
    label: "Negative values",
    input: { values: [-4, -10, -3, -5, -1, -8, -2], kind: "max" },
    explanation: "Priority rules compare numeric order even when values are negative.",
  },
  {
    id: "single-value",
    label: "Single value",
    input: { values: [7], kind: "max" },
    explanation: "A one-node heap is already valid.",
  },
];

export function parentIndex(index: number): number | null {
  return index <= 0 ? null : Math.floor((index - 1) / 2);
}

export function leftChildIndex(index: number): number {
  return 2 * index + 1;
}

export function rightChildIndex(index: number): number {
  return 2 * index + 2;
}

export function finalNonLeafIndex(size: number): number | null {
  return size < 2 ? null : Math.floor(size / 2) - 1;
}

export function heapHeight(size: number): number {
  return size <= 0 ? 0 : Math.floor(Math.log2(size)) + 1;
}

export function hasHigherPriority(left: number, right: number, kind: HeapKind): boolean {
  return kind === "max" ? left > right : left < right;
}

export function heapOrderIsValid(parent: number, child: number, kind: HeapKind): boolean {
  return kind === "max" ? parent >= child : parent <= child;
}

export function validateHeapState(input: Readonly<HeapInput>, size = input.values.length): HeapValidationResult {
  const violations: HeapViolation[] = [];
  const limit = Math.min(size, input.values.length);
  for (let parent = 0; parent < limit; parent += 1) {
    for (const child of [leftChildIndex(parent), rightChildIndex(parent)]) {
      if (child >= limit) continue;
      const parentValue = input.values[parent];
      const childValue = input.values[child];
      if (parentValue === undefined || childValue === undefined) continue;
      if (!heapOrderIsValid(parentValue, childValue, input.kind)) {
        violations.push({ parentIndex: parent, childIndex: child, parentValue, childValue });
      }
    }
  }
  return { valid: violations.length === 0, violations };
}

export function parseHeapValues(text: string, kind: HeapKind): { ok: true; input: HeapInput } | { ok: false; message: string } {
  if (text.trim() === "") return { ok: true, input: { values: [], kind } };
  const parts = text.split(",");
  if (parts.some((part) => part.trim() === "")) {
    return { ok: false, message: "Remove empty comma-separated values." };
  }
  const values = parts.map((part) => Number(part.trim()));
  if (values.some((value) => !Number.isFinite(value))) {
    return { ok: false, message: "Every heap value must be a finite number." };
  }
  if (values.length > heapInputLimits.maximumLength) {
    return { ok: false, message: `Use ${heapInputLimits.maximumLength} or fewer values for this lesson.` };
  }
  return { ok: true, input: { values, kind } };
}

function emptyCounters(): HeapOperationCounters {
  return {
    comparisons: 0,
    swaps: 0,
    arrayWrites: 0,
    siftUpLevels: 0,
    siftDownLevels: 0,
    nodesHeapified: 0,
    maximumSiftDepth: 0,
    traceSteps: 0,
  };
}

export function createHeapSnapshot(input: Readonly<HeapInput>, operation: HeapOperation, validity: HeapValidityState): HeapSnapshot {
  return {
    values: [...input.values],
    heapSize: input.values.length,
    kind: input.kind,
    validity,
    operation,
    activeIndex: null,
    parentIndex: null,
    leftChildIndex: null,
    rightChildIndex: null,
    selectedChildIndex: null,
    comparedIndices: [],
    recentlySwappedIndices: [],
    insertedIndex: null,
    removedValue: null,
    peekedValue: null,
    phase: "idle",
    counters: emptyCounters(),
    status: "idle",
  };
}

function eventId(sequence: number): string {
  return createStableId("heap", sequence);
}

function emit(events: HeapEvent[], event: HeapEventDraft): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as HeapEvent);
}

function source(semanticStepId: string, label: string) {
  return { semanticStepId, blockId: "heap-pseudocode", lineId: semanticStepId, label };
}

function phase(events: HeapEvent[], phaseName: string, semanticStepId: string, explanation: string, reason?: string): void {
  emit(events, {
    type: "PHASE_CHANGED",
    phase: phaseName,
    source: source(semanticStepId, explanation),
    education: { explanation, ...(reason ? { reason } : {}) },
  });
}

function setIndex(events: HeapEvent[], name: string, value: number | null, semanticStepId: string, explanation: string): void {
  emit(events, {
    type: "SET_VARIABLE",
    name,
    value,
    source: source(semanticStepId, explanation),
    education: { explanation },
  });
}

function swap(values: number[], left: number, right: number, events: HeapEvent[], semanticStepId: string, explanation: string): void {
  const leftValue = values[left];
  const rightValue = values[right];
  if (leftValue === undefined || rightValue === undefined) return;
  emit(events, {
    type: "SWAP_VALUES",
    indices: [left, right],
    valuesBefore: [leftValue, rightValue],
    valuesAfter: [rightValue, leftValue],
    source: source(semanticStepId, explanation),
    education: { explanation },
  });
  if (left !== right) {
    values[left] = rightValue;
    values[right] = leftValue;
  }
}

function compare(values: readonly number[], left: number, right: number, events: HeapEvent[], semanticStepId: string, explanation: string): void {
  const leftValue = values[left];
  const rightValue = values[right];
  if (leftValue === undefined || rightValue === undefined) return;
  emit(events, {
    type: "COMPARE_VALUES",
    indices: [left, right],
    values: [leftValue, rightValue],
    source: source(semanticStepId, explanation),
    education: { explanation },
  });
}

function write(values: number[], index: number, value: number, events: HeapEvent[], semanticStepId: string, explanation: string): void {
  const previousValue = values[index] ?? value;
  emit(events, {
    type: "WRITE_VALUE",
    index,
    previousValue,
    value,
    source: source(semanticStepId, explanation),
    education: { explanation },
  });
  values[index] = value;
}

function choosePriorityChild(values: readonly number[], index: number, size: number, kind: HeapKind, events: HeapEvent[]): number | null {
  const left = leftChildIndex(index);
  const right = rightChildIndex(index);
  setIndex(events, "leftChildIndex", left < size ? left : null, "calculate-children", `Left child index is ${left}.`);
  setIndex(events, "rightChildIndex", right < size ? right : null, "calculate-children", `Right child index is ${right}.`);
  if (left >= size) return null;
  if (right >= size) {
    setIndex(events, "selectedChildIndex", left, "choose-priority-child", `Only the left child exists, so index ${left} is selected.`);
    return left;
  }
  compare(values, left, right, events, "choose-priority-child", "Compare children to choose the higher-priority child.");
  const leftValue = values[left] as number;
  const rightValue = values[right] as number;
  const chosen = hasHigherPriority(rightValue, leftValue, kind) ? right : left;
  setIndex(events, "selectedChildIndex", chosen, "choose-priority-child", `Index ${chosen} has higher priority.`);
  return chosen;
}

function siftUp(values: number[], index: number, kind: HeapKind, events: HeapEvent[]): number {
  let current = index;
  let depth = 0;
  while (true) {
    const parent = parentIndex(current);
    setIndex(events, "activeIndex", current, "calculate-parent", `Active index is ${current}.`);
    setIndex(events, "parentIndex", parent, "calculate-parent", parent === null ? "The root has no parent." : `Parent is floor((${current} - 1) / 2) = ${parent}.`);
    if (parent === null) break;
    phase(events, "comparing-with-parent", "compare-with-parent", "Checking the heap invariant.", "Only the path from the inserted node to the root can be invalid.");
    compare(values, parent, current, events, "compare-with-parent", "Compare the active node with its parent.");
    if (heapOrderIsValid(values[parent] as number, values[current] as number, kind)) break;
    phase(events, "sifting-up", "swap-with-parent", "Moving upward.", "Swapping with the parent repairs one level of the path.");
    swap(values, parent, current, events, "swap-with-parent", "Swap the active node with its parent.");
    current = parent;
    depth += 1;
  }
  return depth;
}

function siftDown(values: number[], index: number, size: number, kind: HeapKind, events: HeapEvent[]): number {
  let current = index;
  let depth = 0;
  while (true) {
    phase(events, "selecting-children", "calculate-children", "Inspecting the children.", "Sift-down only follows one path.");
    setIndex(events, "activeIndex", current, "calculate-children", `Active index is ${current}.`);
    const child = choosePriorityChild(values, current, size, kind, events);
    if (child === null) break;
    phase(events, "comparing-with-child", "compare-with-priority-child", "Checking the heap invariant.", "The parent must have at least as much priority as the selected child.");
    compare(values, current, child, events, "compare-with-priority-child", "Compare the active node with the selected child.");
    if (heapOrderIsValid(values[current] as number, values[child] as number, kind)) break;
    phase(events, "sifting-down", "swap-with-child", "Moving downward.", "The higher-priority child must move above the lower-priority parent.");
    swap(values, current, child, events, "swap-with-child", "Swap with the selected child.");
    current = child;
    depth += 1;
  }
  return depth;
}

function createTrace(input: HeapOperationInput, result: HeapState & { removedValue?: number | null; peekedValue?: number | null }, events: readonly HeapEvent[]): HeapExecutionTrace {
  const initialSnapshot = createHeapSnapshot(input, input.operation, input.operation === "build" ? "raw" : validateHeapState(input).valid ? "valid" : "invalid");
  const finalSnapshot = events.reduce(heapSnapshotReducer, initialSnapshot);
  return {
    executionId: `heap-foundations:${input.operation}:${input.kind}:${input.values.join(",")}`,
    algorithmId: "heap-foundations",
    algorithmVersion: "1.9.0",
    input,
    initialSnapshot,
    events,
    finalSnapshot,
    result,
    metadata: { eventCount: events.length },
  };
}

export type HeapOperationResult = HeapState & {
  removedValue?: number | null;
  peekedValue?: number | null;
};

export type HeapExecutionTrace = AlgorithmExecutionTrace<HeapOperationInput, HeapOperationResult, HeapSnapshot, HeapEvent>;

export function createBuildHeapTrace(input: Readonly<HeapInput>): HeapExecutionTrace {
  const events: HeapEvent[] = [];
  const values = [...input.values];
  phase(events, "building-heap", "find-last-parent", "Building the heap.", "Leaf nodes already satisfy the heap invariant.");
  const start = finalNonLeafIndex(values.length);
  setIndex(events, "activeIndex", start, "find-last-parent", start === null ? "There are no parent nodes to heapify." : `Final non-leaf index is floor(${values.length} / 2) - 1 = ${start}.`);
  if (start !== null) {
    for (let index = start; index >= 0; index -= 1) {
      setIndex(events, "heapifyIndex", index, "heapify-node", `Heapifying index ${index}.`);
      siftDown(values, index, values.length, input.kind, events);
    }
  }
  phase(events, "heap-complete", "build-heap-complete", "Heap ready.", "Every parent-child relationship now satisfies the heap invariant.");
  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: values,
    source: source("return-result", "Return heap"),
    education: { explanation: "The heap has been built." },
  });
  return createTrace({ ...input, operation: "build" }, { values, size: values.length, kind: input.kind, validity: "valid" }, events);
}

export function createInsertHeapTrace(input: Readonly<HeapInput>, value: number): HeapExecutionTrace {
  const validation = validateHeapState(input);
  if (!validation.valid) throw new Error("Insert requires a valid heap. Build heap first.");
  const events: HeapEvent[] = [];
  const values = [...input.values];
  phase(events, "appending-value", "append-value", `Adding the new value ${value}.`, "Appending preserves the complete-tree shape.");
  write(values, values.length, value, events, "append-value", `${value} is appended at index ${values.length}.`);
  setIndex(events, "insertedIndex", values.length - 1, "append-value", `Inserted index is ${values.length - 1}.`);
  siftUp(values, values.length - 1, input.kind, events);
  phase(events, "operation-complete", "finish-insertion", "The heap invariant is restored.", "Insertion is complete.");
  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: values,
    source: source("return-result", "Return heap"),
    education: { explanation: "The value has been inserted." },
  });
  return createTrace({ ...input, operation: "insert", value }, { values, size: values.length, kind: input.kind, validity: "valid" }, events);
}

export function createPeekHeapTrace(input: Readonly<HeapInput>): HeapExecutionTrace {
  const validation = validateHeapState(input);
  if (!validation.valid) throw new Error("Peek requires a valid heap. Build heap first.");
  const events: HeapEvent[] = [];
  const root = input.values[0] ?? null;
  phase(events, "reading-root", "read-root", root === null ? "The heap is empty." : `Reading the root value ${root}.`, "Peek is O(1) because the highest-priority value is always index 0.");
  if (root !== null) {
    emit(events, {
      type: "READ_VALUE",
      index: 0,
      value: root,
      variable: "peekedValue",
      source: source("read-root", "Read root"),
      education: { explanation: `Peek returns ${root}.` },
    });
  }
  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: input.values,
    source: source("return-result", "Return heap"),
    education: { explanation: "Peek does not change the heap." },
  });
  return createTrace({ ...input, operation: "peek" }, { values: [...input.values], size: input.values.length, kind: input.kind, validity: "valid", peekedValue: root }, events);
}

export function createRemoveRootHeapTrace(input: Readonly<HeapInput>): HeapExecutionTrace {
  const validation = validateHeapState(input);
  if (!validation.valid) throw new Error("Remove root requires a valid heap. Build heap first.");
  const events: HeapEvent[] = [];
  const values = [...input.values];
  const removedValue = values[0] ?? null;
  phase(events, "reading-root", "read-root", removedValue === null ? "The heap is empty." : `Removing the root value ${removedValue}.`, "The root holds the current highest-priority value.");
  if (removedValue !== null) {
    emit(events, {
      type: "READ_VALUE",
      index: 0,
      value: removedValue,
      variable: "removedValue",
      source: source("read-root", "Read root"),
      education: { explanation: `The removed value is ${removedValue}.` },
    });
  }
  if (values.length <= 1) {
    values.pop();
  } else {
    const last = values[values.length - 1] as number;
    phase(events, "moving-last-value", "move-last-to-root", "Preserving the complete-tree shape.", "The final value moves to the root before the heap shrinks.");
    write(values, 0, last, events, "move-last-to-root", `${last} moves to index 0.`);
    phase(events, "shrinking-heap", "decrease-heap-size", "Reducing the heap.", "The former final position is removed from the active heap.");
    values.pop();
    setIndex(events, "heapSize", values.length, "decrease-heap-size", `Heap size is now ${values.length}.`);
    siftDown(values, 0, values.length, input.kind, events);
  }
  phase(events, "operation-complete", "finish-removal", "The heap invariant is restored.", "Removal is complete.");
  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: values,
    source: source("return-result", "Return heap"),
    education: { explanation: "The root has been removed." },
  });
  return createTrace({ ...input, operation: "remove-root" }, { values, size: values.length, kind: input.kind, validity: "valid", removedValue }, events);
}

export function createHeapOperationTrace(input: HeapOperationInput): HeapExecutionTrace {
  switch (input.operation) {
    case "build":
      return createBuildHeapTrace(input);
    case "insert":
      return createInsertHeapTrace(input, input.value);
    case "peek":
      return createPeekHeapTrace(input);
    case "remove-root":
      return createRemoveRootHeapTrace(input);
  }
}

export const heapSnapshotReducer: SnapshotReducer<HeapSnapshot, HeapEvent> = (snapshot, event) => {
  const counters = { ...snapshot.counters, traceSteps: event.sequence + 1 };
  switch (event.type) {
    case "PHASE_CHANGED":
      return { ...snapshot, phase: event.phase, counters, status: "running" };
    case "SET_VARIABLE": {
      const numberValue = typeof event.value === "number" ? event.value : null;
      return {
        ...snapshot,
        activeIndex: event.name === "activeIndex" || event.name === "heapifyIndex" ? numberValue : snapshot.activeIndex,
        parentIndex: event.name === "parentIndex" ? numberValue : snapshot.parentIndex,
        leftChildIndex: event.name === "leftChildIndex" ? numberValue : snapshot.leftChildIndex,
        rightChildIndex: event.name === "rightChildIndex" ? numberValue : snapshot.rightChildIndex,
        selectedChildIndex: event.name === "selectedChildIndex" ? numberValue : snapshot.selectedChildIndex,
        insertedIndex: event.name === "insertedIndex" ? numberValue : snapshot.insertedIndex,
        heapSize: event.name === "heapSize" && typeof event.value === "number" ? event.value : snapshot.heapSize,
        counters: {
          ...counters,
          nodesHeapified: event.name === "heapifyIndex" ? snapshot.counters.nodesHeapified + 1 : snapshot.counters.nodesHeapified,
        },
        status: "running",
      };
    }
    case "COMPARE_VALUES":
      return {
        ...snapshot,
        comparedIndices: event.indices,
        counters: { ...counters, comparisons: snapshot.counters.comparisons + 1 },
        status: "running",
      };
    case "SWAP_VALUES": {
      const [left, right] = event.indices;
      const values = [...snapshot.values];
      const leftValue = values[left];
      const rightValue = values[right];
      if (leftValue !== undefined && rightValue !== undefined && left !== right) {
        values[left] = rightValue;
        values[right] = leftValue;
      }
      const siftUp = event.source?.semanticStepId === "swap-with-parent" ? 1 : 0;
      const siftDown = event.source?.semanticStepId === "swap-with-child" ? 1 : 0;
      const nextSiftUp = snapshot.counters.siftUpLevels + siftUp;
      const nextSiftDown = snapshot.counters.siftDownLevels + siftDown;
      return {
        ...snapshot,
        values,
        recentlySwappedIndices: event.indices,
        activeIndex: event.source?.semanticStepId === "swap-with-parent" ? left : event.source?.semanticStepId === "swap-with-child" ? right : snapshot.activeIndex,
        counters: {
          ...counters,
          swaps: snapshot.counters.swaps + (left === right ? 0 : 1),
          arrayWrites: snapshot.counters.arrayWrites + (left === right ? 0 : 2),
          siftUpLevels: nextSiftUp,
          siftDownLevels: nextSiftDown,
          maximumSiftDepth: Math.max(snapshot.counters.maximumSiftDepth, nextSiftUp, nextSiftDown),
        },
        status: "running",
      };
    }
    case "WRITE_VALUE": {
      const values = [...snapshot.values];
      values[event.index] = event.value;
      return {
        ...snapshot,
        values,
        heapSize: Math.max(snapshot.heapSize, event.index + 1),
        activeIndex: event.index,
        counters: { ...counters, arrayWrites: snapshot.counters.arrayWrites + 1 },
        status: "running",
      };
    }
    case "READ_VALUE":
      return {
        ...snapshot,
        activeIndex: event.index,
        removedValue: event.variable === "removedValue" ? event.value : snapshot.removedValue,
        peekedValue: event.variable === "peekedValue" ? event.value : snapshot.peekedValue,
        counters,
        status: "running",
      };
    case "MARK_RANGE":
    case "COPY_VALUE":
      return { ...snapshot, counters, status: "running" };
    case "EXECUTION_COMPLETED":
      return {
        ...snapshot,
        values: [...event.result],
        heapSize: event.result.length,
        validity: "valid",
        phase: "completed",
        activeIndex: null,
        parentIndex: null,
        leftChildIndex: null,
        rightChildIndex: null,
        selectedChildIndex: null,
        comparedIndices: [],
        recentlySwappedIndices: [],
        counters,
        status: "completed",
      };
  }
};

export function getHeapIndexRelationships(index: number, size: number) {
  const parent = parentIndex(index);
  const left = leftChildIndex(index);
  const right = rightChildIndex(index);
  return {
    index,
    parentIndex: parent !== null && parent < size ? parent : null,
    leftChildIndex: left < size ? left : null,
    rightChildIndex: right < size ? right : null,
    parentFormula: index === 0 ? "root has no parent" : `floor((${index} - 1) / 2) = ${parent}`,
    leftFormula: `2 x ${index} + 1 = ${left}`,
    rightFormula: `2 x ${index} + 2 = ${right}`,
  };
}

export function presentHeapAction(event: HeapEvent | null, snapshot: HeapSnapshot): { title: string; actionLabel: string; summary: string; why: string } {
  if (!event) {
    return {
      title: "Heap ready",
      actionLabel: "Initial heap state",
      summary: "The current values are ready for a heap operation.",
      why: "The tree and array show the same complete binary tree.",
    };
  }
  const explanation = event.education?.explanation ?? "The heap operation advanced.";
  const reason = event.education?.reason ?? "This step maintains either complete-tree shape or heap order.";
  switch (event.source?.semanticStepId) {
    case "append-value":
      return { title: "Adding the new value", actionLabel: "Append", summary: explanation, why: "Appending at the end preserves the complete-tree shape." };
    case "calculate-parent":
      return { title: "Finding the parent", actionLabel: "Parent index", summary: explanation, why: "Zero-based heaps use floor((i - 1) / 2) to find the parent." };
    case "compare-with-parent":
      return { title: "Checking the heap invariant", actionLabel: "Compare parent", summary: explanation, why: snapshot.kind === "max" ? "A max-heap parent must be at least as large as its child." : "A min-heap parent must be no larger than its child." };
    case "swap-with-parent":
      return { title: "Moving the value upward", actionLabel: "Sift up", summary: explanation, why: reason };
    case "read-root":
      return { title: snapshot.operation === "peek" ? "Reading the highest-priority value" : "Removing the highest-priority value", actionLabel: "Root", summary: explanation, why: "Peek is O(1) because the priority value is always stored at index 0." };
    case "move-last-to-root":
      return { title: "Preserving the complete-tree shape", actionLabel: "Move last value", summary: explanation, why: reason };
    case "choose-priority-child":
      return { title: "Choosing the higher-priority child", actionLabel: "Choose child", summary: explanation, why: "Sift-down must choose the child that can satisfy the parent-child invariant." };
    case "compare-with-priority-child":
      return { title: "Checking the heap invariant", actionLabel: "Compare child", summary: explanation, why: reason };
    case "swap-with-child":
      return { title: "Moving the value downward", actionLabel: "Sift down", summary: explanation, why: reason };
    case "build-heap-complete":
    case "finish-insertion":
    case "finish-removal":
      return { title: "The heap invariant is restored", actionLabel: "Complete", summary: explanation, why: reason };
    default:
      return { title: event.source?.label ?? "Heap step", actionLabel: event.type.replaceAll("_", " ").toLowerCase(), summary: explanation, why: reason };
  }
}

export function generateHeapPredictionQuestions(trace: HeapExecutionTrace): readonly PredictionQuestion[] {
  const questions: PredictionQuestion[] = [];
  const firstParent = trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "parentIndex" && typeof event.value === "number");
  if (firstParent?.type === "SET_VARIABLE") {
    questions.push({
      id: `${trace.executionId}:parent:${firstParent.sequence}`,
      type: "STATE_REASONING",
      checkpointPosition: "beginning",
      prompt: "Which formula finds the parent index?",
      triggerSequence: firstParent.sequence,
      options: [
        { id: "parent", label: "floor((i - 1) / 2)" },
        { id: "left", label: "2 x i + 1" },
        { id: "right", label: "2 x i + 2" },
      ],
      correctOptionId: "parent",
      explanation: "With zero-based heap arrays, the parent is floor((i - 1) / 2).",
    });
  }
  const childChoice = trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "selectedChildIndex" && typeof event.value === "number");
  if (childChoice?.type === "SET_VARIABLE") {
    questions.push({
      id: `${trace.executionId}:child:${childChoice.sequence}`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-a",
      prompt: trace.input.kind === "max" ? "Which child should sift-down prefer in a max-heap?" : "Which child should sift-down prefer in a min-heap?",
      triggerSequence: childChoice.sequence,
      options: [
        { id: "priority", label: trace.input.kind === "max" ? "The larger child" : "The smaller child" },
        { id: "left", label: "Always the left child" },
        { id: "right", label: "Always the right child" },
      ],
      correctOptionId: "priority",
      explanation: "Sift-down chooses the higher-priority child so the parent can satisfy the invariant against both children.",
    });
  }
  const build = trace.input.operation === "build" ? trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "activeIndex") : null;
  if (build?.type === "SET_VARIABLE") {
    questions.push({
      id: `${trace.executionId}:build:${build.sequence}`,
      type: "STATE_REASONING",
      checkpointPosition: "beginning",
      prompt: "Why does build heap start at the final non-leaf node?",
      triggerSequence: build.sequence,
      options: [
        { id: "leaves-valid", label: "Leaves already have no children to violate heap order" },
        { id: "root-first", label: "The root is always heapified first" },
        { id: "sorted", label: "The array is already sorted" },
      ],
      correctOptionId: "leaves-valid",
      explanation: "Leaf nodes are already valid heaps, so bottom-up construction starts from the last parent.",
    });
  }
  return questions.slice(0, 4);
}

function block(id: string, language: AlgorithmSourceBlock["language"], title: string, lines: readonly [string, string, number][]): AlgorithmSourceBlock {
  return {
    id,
    language,
    title,
    lines: lines.map(([lineId, code, indentation], index) => ({
      id: lineId,
      lineNumber: index + 1,
      code,
      indentation,
    })),
  };
}

const sourceLines: readonly [string, string, number][] = [
  ["append-value", "append value to the end", 1],
  ["calculate-parent", "parent = floor((index - 1) / 2)", 1],
  ["compare-with-parent", "if heap order is valid, stop", 1],
  ["swap-with-parent", "swap value with parent and continue upward", 1],
  ["read-root", "removed value = heap root", 1],
  ["move-last-to-root", "move final value to root", 1],
  ["decrease-heap-size", "remove final heap position", 1],
  ["calculate-children", "left = 2 * index + 1; right = 2 * index + 2", 1],
  ["choose-priority-child", "choose the higher-priority child", 1],
  ["compare-with-priority-child", "if heap order is valid, stop", 1],
  ["swap-with-child", "swap with child and continue downward", 1],
  ["find-last-parent", "start at floor(n / 2) - 1", 1],
  ["heapify-node", "sift each parent down moving backward", 1],
  ["build-heap-complete", "the array is now a heap", 1],
  ["finish-insertion", "insertion complete", 1],
  ["finish-removal", "removal complete", 1],
  ["return-result", "return heap", 1],
];

export const heapSourceBlocks: readonly AlgorithmSourceBlock[] = [
  block("heap-pseudocode", "pseudocode", "Heap Operations Pseudocode", sourceLines),
  block("heap-typescript", "typescript", "Heap Operations TypeScript", [
    ["append-value", "values.push(value);", 1],
    ["calculate-parent", "const parent = Math.floor((index - 1) / 2);", 1],
    ["compare-with-parent", "if (isValidParent(values[parent], values[index])) break;", 1],
    ["swap-with-parent", "[values[parent], values[index]] = [values[index], values[parent]];", 1],
    ["read-root", "const removed = values[0];", 1],
    ["move-last-to-root", "values[0] = values[values.length - 1];", 1],
    ["decrease-heap-size", "values.pop();", 1],
    ["calculate-children", "const left = 2 * index + 1; const right = 2 * index + 2;", 1],
    ["choose-priority-child", "const child = higherPriorityChild(values, left, right);", 1],
    ["compare-with-priority-child", "if (isValidParent(values[index], values[child])) break;", 1],
    ["swap-with-child", "[values[index], values[child]] = [values[child], values[index]];", 1],
    ["find-last-parent", "let index = Math.floor(values.length / 2) - 1;", 1],
    ["heapify-node", "for (; index >= 0; index -= 1) siftDown(values, index);", 1],
    ["build-heap-complete", "return values;", 1],
    ["finish-insertion", "return values;", 1],
    ["finish-removal", "return { removed, values };", 1],
    ["return-result", "return values;", 1],
  ]),
  block("heap-javascript", "javascript", "Heap Operations JavaScript", sourceLines),
  block("heap-python", "python", "Heap Operations Python", sourceLines),
  block("heap-java", "java", "Heap Operations Java", sourceLines),
];

export const heapSemanticSourceMap: readonly SemanticSourceReference[] = sourceLines.map(([semanticStepId]) => ({
  semanticStepId,
  fallbackLabel: semanticStepId.replaceAll("-", " "),
  references: heapSourceBlocks.map((sourceBlock) => ({ blockId: sourceBlock.id, lineIds: [semanticStepId] })),
}));

export const heapFoundationsPresenter = {
  id: "heap-foundations-presenter",
  lessonId: "heap-foundations",
  sections: ["heap tree", "heap array", "index relationship explorer", "current action", "operation state", "metrics", "source"] as const,
};
