import {
  type AlgorithmEvent,
  type AlgorithmExecutionTrace,
  type CallStackFrame,
  validateTrace,
} from "@alp/algorithm-engine";
import { createStableId } from "@alp/shared";
import type { AlgorithmDefinition } from "../contracts/algorithm-definition";
import type { AlgorithmLesson } from "../sorting/lesson";
import {
  defaultSortingInput,
  validateNumericArrayInput,
  type NumericArrayInput,
} from "../sorting/input";
import type { SortingAlgorithmMetadata } from "../sorting/metadata";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "../sorting/source";
import type { PredictionQuestion } from "../sorting/prediction-runtime";

export const mergeSortMetadata = {
  algorithmId: "merge-sort",
  algorithmVersion: "1.6.0",
} as const;

export const mergeSortComplexity = {
  best: { class: "O(n log n)", label: "linearithmic best case" },
  average: { class: "O(n log n)", label: "linearithmic average case" },
  worst: { class: "O(n log n)", label: "linearithmic worst case" },
  space: {
    class: "O(n)",
    label: "linear auxiliary buffer plus logarithmic call stack",
    note: "This implementation uses one reusable auxiliary buffer proportional to the input size.",
  },
} as const;

export type MergeSortCounters = {
  functionCalls: number;
  baseCaseChecks: number;
  rangeSplits: number;
  mergeComparisons: number;
  temporaryWrites: number;
  arrayWrites: number;
  completedMerges: number;
  maximumRecursionDepth: number;
  traceSteps: number;
};

export type MergeSortFrameLocals = {
  start: number;
  end: number;
  middle?: number;
  leftComplete?: boolean;
  rightComplete?: boolean;
  phase?: string;
};

export type MergeSortTreeNode = {
  id: string;
  frameId: string;
  start: number;
  end: number;
  depth: number;
  parentFrameId: string | null;
  status: "waiting" | "active" | "base-case" | "ready-to-merge" | "merged" | "completed";
};

export type MergeSortSnapshot = {
  values: readonly number[];
  auxiliaryValues: readonly (number | null)[];
  frames: readonly CallStackFrame[];
  activeFrameId: string | null;
  activeRange: { start: number; end: number } | null;
  leftRange: { start: number; end: number } | null;
  rightRange: { start: number; end: number } | null;
  completedRanges: readonly { start: number; end: number }[];
  treeNodes: readonly MergeSortTreeNode[];
  mergeState: {
    leftPointer: number | null;
    rightPointer: number | null;
    writePointer: number | null;
    auxiliaryWriteIndex: number | null;
    selectedValue: number | null;
    exhaustedSide: "left" | "right" | null;
  };
  maximumDepth: number;
  phase: string;
  counters: MergeSortCounters;
  status: "idle" | "running" | "completed";
};

type MergeSortEvent = AlgorithmEvent;
type MergeSortEventDraft = MergeSortEvent extends infer TEvent
  ? TEvent extends MergeSortEvent
    ? Omit<TEvent, "id" | "sequence">
    : never
  : never;

const sourceBlockIds = {
  pseudocode: "merge-sort-pseudocode",
  typescript: "merge-sort-typescript",
  javascript: "merge-sort-javascript",
  python: "merge-sort-python",
  java: "merge-sort-java",
} as const;

export const mergeSortSemanticSteps = [
  "copy-input",
  "create-buffer",
  "enter-range",
  "check-base-case",
  "calculate-middle",
  "call-left-half",
  "resume-after-left",
  "call-right-half",
  "resume-after-right",
  "initialize-merge-pointers",
  "compare-left-and-right",
  "copy-left-value",
  "copy-right-value",
  "drain-left-remainder",
  "drain-right-remainder",
  "write-merged-range",
  "return-range",
  "return-result",
] as const;

function eventId(sequence: number): string {
  return createStableId("merge", sequence);
}

function emit(events: MergeSortEvent[], event: MergeSortEventDraft): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as MergeSortEvent);
}

function source(semanticStepId: (typeof mergeSortSemanticSteps)[number], lineId: string, line: number, label: string) {
  return { semanticStepId, blockId: sourceBlockIds.pseudocode, lineId, line, label };
}

function frameId(start: number, end: number, depth: number): string {
  return `merge-sort-${start}-${end}-depth-${depth}`;
}

function createFrame(start: number, end: number, depth: number, callerFrameId?: string): CallStackFrame {
  return {
    id: frameId(start, end, depth),
    functionName: "mergeSortRange",
    depth,
    status: "active",
    parameters: { start, end },
    locals: { start, end, phase: "entering-range" } satisfies MergeSortFrameLocals,
    ...(callerFrameId ? { callerFrameId } : {}),
  };
}

function valueAt(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new Error(`Missing Merge Sort value at index ${index}.`);
  }
  return value;
}

export function mergeSort(input: readonly number[]): number[] {
  const values = [...input];
  const buffer = new Array<number>(values.length);
  sortRange(values, buffer, 0, values.length - 1);
  return values;
}

function sortRange(values: number[], buffer: number[], start: number, end: number): void {
  if (start >= end) return;
  const middle = Math.floor((start + end) / 2);
  sortRange(values, buffer, start, middle);
  sortRange(values, buffer, middle + 1, end);
  mergeRanges(values, buffer, start, middle, end);
}

function mergeRanges(values: number[], buffer: number[], start: number, middle: number, end: number): void {
  let left = start;
  let right = middle + 1;
  let output = start;
  while (left <= middle && right <= end) {
    const leftValue = valueAt(values, left);
    const rightValue = valueAt(values, right);
    if (leftValue <= rightValue) {
      buffer[output] = leftValue;
      left += 1;
    } else {
      buffer[output] = rightValue;
      right += 1;
    }
    output += 1;
  }
  while (left <= middle) {
    buffer[output] = values[left] as number;
    left += 1;
    output += 1;
  }
  while (right <= end) {
    buffer[output] = values[right] as number;
    right += 1;
    output += 1;
  }
  for (let index = start; index <= end; index += 1) {
    values[index] = buffer[index] as number;
  }
}

export function createMergeSortSnapshot(values: readonly number[]): MergeSortSnapshot {
  return {
    values: [...values],
    auxiliaryValues: Array.from({ length: values.length }, () => null),
    frames: [],
    activeFrameId: null,
    activeRange: null,
    leftRange: null,
    rightRange: null,
    completedRanges: [],
    treeNodes: [],
    mergeState: {
      leftPointer: null,
      rightPointer: null,
      writePointer: null,
      auxiliaryWriteIndex: null,
      selectedValue: null,
      exhaustedSide: null,
    },
    maximumDepth: 0,
    phase: "initial",
    counters: {
      functionCalls: 0,
      baseCaseChecks: 0,
      rangeSplits: 0,
      mergeComparisons: 0,
      temporaryWrites: 0,
      arrayWrites: 0,
      completedMerges: 0,
      maximumRecursionDepth: 0,
      traceSteps: 0,
    },
    status: "idle",
  };
}

function activeOnly(frames: readonly CallStackFrame[], activeFrameId: string): readonly CallStackFrame[] {
  return frames.map((frame) =>
    frame.id === activeFrameId ? { ...frame, status: "active" } : { ...frame, status: "waiting" },
  );
}

function updateFrame(
  frames: readonly CallStackFrame[],
  frameId: string,
  updater: (frame: CallStackFrame) => CallStackFrame,
): readonly CallStackFrame[] {
  return frames.map((frame) => (frame.id === frameId ? updater(frame) : frame));
}

function rangeFromFrame(frame: CallStackFrame | undefined): { start: number; end: number } | null {
  const start = frame?.parameters.start;
  const end = frame?.parameters.end;
  return typeof start === "number" && typeof end === "number" ? { start, end } : null;
}

function setNodeStatus(
  nodes: readonly MergeSortTreeNode[],
  frameId: string,
  status: MergeSortTreeNode["status"],
): readonly MergeSortTreeNode[] {
  return nodes.map((node) => (node.frameId === frameId ? { ...node, status } : node));
}

export function mergeSortSnapshotReducer(
  snapshot: Readonly<MergeSortSnapshot>,
  event: MergeSortEvent,
): MergeSortSnapshot {
  const counters = { ...snapshot.counters, traceSteps: event.sequence + 1 };
  switch (event.type) {
    case "PHASE_CHANGED":
      return {
        ...snapshot,
        phase: event.phase,
        counters: {
          ...counters,
          baseCaseChecks:
            event.phase === "checking-base-case"
              ? snapshot.counters.baseCaseChecks + 1
              : snapshot.counters.baseCaseChecks,
        },
        status: "running",
      };
    case "MARK_RANGE": {
      const activeRange = { start: event.start, end: event.end };
      if (event.role === "frame") {
        const frame: CallStackFrame = {
          id: event.frameId ?? `${event.start}-${event.end}`,
          functionName: "mergeSortRange",
          depth: event.depth ?? 1,
          status: "active",
          parameters: { start: event.start, end: event.end },
          locals: { start: event.start, end: event.end, phase: "entering-range" },
          ...(event.parentFrameId ? { callerFrameId: event.parentFrameId } : {}),
        };
        const node: MergeSortTreeNode = {
          id: `${event.frameId ?? `${event.start}-${event.end}`}-node`,
          frameId: event.frameId ?? `${event.start}-${event.end}`,
          start: event.start,
          end: event.end,
          depth: event.depth ?? 1,
          parentFrameId: event.parentFrameId ?? null,
          status: "active",
        };
        return {
          ...snapshot,
          activeRange,
          frames: [...activeOnly(snapshot.frames, frame.id), frame],
          activeFrameId: frame.id,
          treeNodes: [...snapshot.treeNodes, node],
          maximumDepth: Math.max(snapshot.maximumDepth, frame.depth),
          counters: {
            ...counters,
            functionCalls: snapshot.counters.functionCalls + 1,
            maximumRecursionDepth: Math.max(snapshot.counters.maximumRecursionDepth, frame.depth),
          },
          status: "running",
        };
      }
      if (event.role === "left-half") {
        return { ...snapshot, leftRange: activeRange, counters, status: "running" };
      }
      if (event.role === "right-half") {
        return { ...snapshot, rightRange: activeRange, counters, status: "running" };
      }
      if (event.role === "completed") {
        const remainingFrames = event.frameId
          ? snapshot.frames.filter((frame) => frame.id !== event.frameId)
          : snapshot.frames;
        const activeFrame = remainingFrames.at(-1);
        return {
          ...snapshot,
          frames: activeFrame ? activeOnly(remainingFrames, activeFrame.id) : remainingFrames,
          activeFrameId: activeFrame?.id ?? null,
          activeRange: rangeFromFrame(activeFrame),
          completedRanges: [...snapshot.completedRanges, activeRange],
          treeNodes: event.frameId
            ? setNodeStatus(snapshot.treeNodes, event.frameId, event.label === "base case" ? "base-case" : "merged")
            : snapshot.treeNodes,
          counters: {
            ...counters,
            completedMerges:
              event.label === "merged range"
                ? snapshot.counters.completedMerges + 1
                : snapshot.counters.completedMerges,
          },
          status: "running",
        };
      }
      return { ...snapshot, activeRange, counters, status: "running" };
    }
    case "SET_VARIABLE": {
      const nextFrames = event.frameId
        ? updateFrame(snapshot.frames, event.frameId, (frame) => ({
            ...frame,
            locals: { ...frame.locals, [event.name]: event.value },
          }))
        : snapshot.frames;
      const nextMergeState = { ...snapshot.mergeState };
      if (event.name === "leftPointer" && typeof event.value === "number") nextMergeState.leftPointer = event.value;
      if (event.name === "rightPointer" && typeof event.value === "number") nextMergeState.rightPointer = event.value;
      if (event.name === "writePointer" && typeof event.value === "number") {
        nextMergeState.writePointer = event.value;
        nextMergeState.auxiliaryWriteIndex = event.value;
      }
      if (event.name === "selectedValue") nextMergeState.selectedValue = typeof event.value === "number" ? event.value : null;
      if (event.name === "exhaustedSide") {
        nextMergeState.exhaustedSide = event.value === "left" || event.value === "right" ? event.value : null;
      }
      return {
        ...snapshot,
        frames: nextFrames,
        mergeState: nextMergeState,
        counters: {
          ...counters,
          rangeSplits: snapshot.counters.rangeSplits + (event.name === "middle" ? 1 : 0),
        },
        status: "running",
      };
    }
    case "READ_VALUE":
      return { ...snapshot, counters, status: "running" };
    case "COMPARE_VALUES":
      return {
        ...snapshot,
        mergeState: {
          ...snapshot.mergeState,
          leftPointer: event.indices[0],
          rightPointer: event.indices[1],
        },
        counters: { ...counters, mergeComparisons: snapshot.counters.mergeComparisons + 1 },
        status: "running",
      };
    case "COPY_VALUE": {
      const values = [...snapshot.values];
      const auxiliaryValues = [...snapshot.auxiliaryValues];
      if (event.to.collection === "buffer") auxiliaryValues[event.to.index] = event.value;
      if (event.to.collection === "values") values[event.to.index] = event.value;
      return {
        ...snapshot,
        values,
        auxiliaryValues,
        mergeState: {
          ...snapshot.mergeState,
          auxiliaryWriteIndex: event.to.collection === "buffer" ? event.to.index : snapshot.mergeState.auxiliaryWriteIndex,
          writePointer: event.to.index,
          selectedValue: event.value,
        },
        counters: {
          ...counters,
          temporaryWrites: snapshot.counters.temporaryWrites + (event.to.collection === "buffer" ? 1 : 0),
          arrayWrites: snapshot.counters.arrayWrites + (event.to.collection === "values" ? 1 : 0),
        },
        status: "running",
      };
    }
    case "WRITE_VALUE":
      return {
        ...snapshot,
        values: snapshot.values.map((value, index) => (index === event.index ? event.value : value)),
        counters: { ...counters, arrayWrites: snapshot.counters.arrayWrites + 1 },
        status: "running",
      };
    case "SWAP_VALUES":
      return { ...snapshot, counters, status: "running" };
    case "EXECUTION_COMPLETED":
      return {
        ...snapshot,
        values: [...event.result],
        frames: [],
        activeFrameId: null,
        activeRange: event.result.length > 0 ? { start: 0, end: event.result.length - 1 } : null,
        completedRanges:
          event.result.length > 0
            ? [...snapshot.completedRanges, { start: 0, end: event.result.length - 1 }]
            : snapshot.completedRanges,
        treeNodes: snapshot.treeNodes.map((node) => ({ ...node, status: "completed" })),
        phase: "completed",
        counters,
        status: "completed",
      };
  }
}

function mergeSortEvents(input: Readonly<NumericArrayInput>): readonly MergeSortEvent[] {
  const issues = validateNumericArrayInput(input);
  if (issues.length > 0) throw new Error(issues.map((issue) => issue.message).join(" "));
  const values = [...input.values];
  const buffer = new Array<number | null>(values.length).fill(null);
  const events: MergeSortEvent[] = [];

  emit(events, {
    type: "PHASE_CHANGED",
    phase: "copy-input",
    source: source("copy-input", "copy-input", 1, "Copy caller input"),
    education: {
      explanation: "Copy the input before sorting.",
      reason: "Merge Sort returns a sorted copy and does not mutate caller-owned input.",
      concept: "input ownership",
    },
  });
  emit(events, {
    type: "PHASE_CHANGED",
    phase: "create-buffer",
    source: source("create-buffer", "create-buffer", 2, "Create reusable buffer"),
    education: {
      explanation: "Create one temporary buffer for merging.",
      reason: "The buffer holds copied values during each merge and avoids allocating a new full array in every call.",
      concept: "auxiliary storage",
    },
  });

  const sortWithTrace = (start: number, end: number, depth: number, caller?: CallStackFrame): void => {
    const currentFrame = createFrame(start, end, depth, caller?.id);
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "entering-range",
      source: source("enter-range", "enter-range", 4, "Enter range"),
      education: {
        explanation: `Opening a smaller sorting problem for indices ${start} through ${end}.`,
        reason: "Each recursive call owns one subarray range.",
        concept: "recursive subproblem",
      },
    });
    emit(events, {
      type: "MARK_RANGE",
      start,
      end,
      label: "active range",
      role: "frame",
      frameId: currentFrame.id,
      depth,
      ...(caller?.id ? { parentFrameId: caller.id } : {}),
      source: source("enter-range", "enter-range", 4, "Track recursive range"),
      education: {
        explanation: `Merge Sort is now responsible for indices ${start} through ${end}.`,
        reason: "The range boundaries are inclusive.",
        concept: "range ownership",
      },
    });
    emit(events, {
      type: "SET_VARIABLE",
      name: "functionCall",
      value: depth,
      frameId: currentFrame.id,
      source: source("enter-range", "enter-range", 4, "Create frame"),
      education: { explanation: "A stack frame is created for this range.", concept: "stack frame" },
    });

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "checking-base-case",
      source: source("check-base-case", "check-base-case", 5, "Check base case"),
      education: {
        explanation: "Checking whether this range needs sorting.",
        reason: "A range with zero or one value is already sorted.",
        concept: "base case",
      },
    });

    if (start >= end) {
      emit(events, {
        type: "MARK_RANGE",
        start,
        end,
        label: "base case",
        role: "completed",
        frameId: currentFrame.id,
        source: source("check-base-case", "check-base-case", 5, "Base case"),
        education: {
          explanation: "This subarray is already sorted.",
          reason: "A single value needs no further division, so the call returns immediately.",
          concept: "base case",
        },
      });
      emit(events, {
        type: "PHASE_CHANGED",
        phase: "returning-sorted-range",
        source: source("return-range", "return-range", 17, "Return base range"),
        education: {
          explanation: `Indices ${start} through ${end} return to the caller.`,
          reason: "The caller can continue after this subproblem finishes.",
          concept: "return flow",
        },
      });
      return;
    }

    const middle = Math.floor((start + end) / 2);
    emit(events, {
      type: "SET_VARIABLE",
      name: "middle",
      value: middle,
      frameId: currentFrame.id,
      source: source("calculate-middle", "calculate-middle", 8, "Calculate midpoint"),
      education: {
        explanation: `Indices ${start} through ${end} are divided at midpoint ${middle}.`,
        reason: `The left range is ${start} through ${middle}; the right range is ${middle + 1} through ${end}.`,
        concept: "divide",
      },
    });
    emit(events, {
      type: "MARK_RANGE",
      start,
      end: middle,
      label: "left half",
      role: "left-half",
      frameId: currentFrame.id,
      source: source("calculate-middle", "left-range", 9, "Mark left half"),
    });
    emit(events, {
      type: "MARK_RANGE",
      start: middle + 1,
      end,
      label: "right half",
      role: "right-half",
      frameId: currentFrame.id,
      source: source("calculate-middle", "right-range", 10, "Mark right half"),
    });

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "sorting-left-half",
      source: source("call-left-half", "call-left-half", 11, "Call left half"),
      education: {
        explanation: "Sorting the left half first.",
        reason: `The current call waits while Merge Sort handles indices ${start} through ${middle}.`,
        concept: "left recursive call",
      },
    });
    sortWithTrace(start, middle, depth + 1, currentFrame);
    emit(events, {
      type: "SET_VARIABLE",
      name: "leftComplete",
      value: true,
      frameId: currentFrame.id,
      source: source("resume-after-left", "call-left-half", 11, "Resume after left"),
      education: {
        explanation: "The left half is sorted.",
        reason: "The current frame resumes and now calls Merge Sort for the right half.",
        concept: "caller resumption",
      },
    });

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "sorting-right-half",
      source: source("call-right-half", "call-right-half", 12, "Call right half"),
      education: {
        explanation: "Sorting the right half.",
        reason: `The current call waits while Merge Sort handles indices ${middle + 1} through ${end}.`,
        concept: "right recursive call",
      },
    });
    sortWithTrace(middle + 1, end, depth + 1, currentFrame);
    emit(events, {
      type: "SET_VARIABLE",
      name: "rightComplete",
      value: true,
      frameId: currentFrame.id,
      source: source("resume-after-right", "call-right-half", 12, "Resume after right"),
      education: {
        explanation: "Both halves are sorted.",
        reason: "The algorithm can now combine them into one sorted range.",
        concept: "merge readiness",
      },
    });

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "preparing-merge",
      source: source("initialize-merge-pointers", "merge-function", 14, "Prepare merge"),
      education: {
        explanation: "Merging two sorted halves.",
        reason: "The merge is efficient because both halves are already sorted.",
        concept: "merge",
      },
    });

    let left = start;
    let right = middle + 1;
    let output = start;
    emit(events, { type: "SET_VARIABLE", name: "leftPointer", value: left, frameId: currentFrame.id, source: source("initialize-merge-pointers", "left-pointer", 15, "Set left pointer") });
    emit(events, { type: "SET_VARIABLE", name: "rightPointer", value: right, frameId: currentFrame.id, source: source("initialize-merge-pointers", "right-pointer", 16, "Set right pointer") });
    emit(events, { type: "SET_VARIABLE", name: "writePointer", value: output, frameId: currentFrame.id, source: source("initialize-merge-pointers", "output-pointer", 17, "Set output pointer") });

    while (left <= middle && right <= end) {
      const leftValue = valueAt(values, left);
      const rightValue = valueAt(values, right);
      emit(events, {
        type: "COMPARE_VALUES",
        indices: [left, right],
        values: [leftValue, rightValue],
        source: source("compare-left-and-right", "compare-left-and-right", 19, "Compare merge values"),
        education: {
          explanation: `${leftValue} and ${rightValue} are compared.`,
          reason:
            leftValue <= rightValue
              ? `${leftValue} is copied next. Equal values would also come from the left to preserve stability.`
              : `${rightValue} is smaller, so it is copied next.`,
          concept: "merge comparison",
        },
      });
      if (leftValue <= rightValue) {
        buffer[output] = leftValue;
        emit(events, {
          type: "COPY_VALUE",
          from: { collection: "values", index: left },
          to: { collection: "buffer", index: output },
          value: leftValue,
          previousValue: null,
          source: source("copy-left-value", "copy-left-value", 20, "Copy left value"),
          education: {
            explanation: `${leftValue} is copied from the left half into temporary output.`,
            reason: "Choosing the left-side value on equality preserves stability.",
            concept: "stable merge",
          },
        });
        left += 1;
        emit(events, { type: "SET_VARIABLE", name: "leftPointer", value: left, frameId: currentFrame.id, source: source("copy-left-value", "move-left-pointer", 21, "Advance left pointer") });
      } else {
        buffer[output] = rightValue;
        emit(events, {
          type: "COPY_VALUE",
          from: { collection: "values", index: right },
          to: { collection: "buffer", index: output },
          value: rightValue,
          previousValue: null,
          source: source("copy-right-value", "copy-right-value", 23, "Copy right value"),
          education: {
            explanation: `${rightValue} is copied from the right half into temporary output.`,
            reason: "It is the smaller current value.",
            concept: "merge selection",
          },
        });
        right += 1;
        emit(events, { type: "SET_VARIABLE", name: "rightPointer", value: right, frameId: currentFrame.id, source: source("copy-right-value", "move-right-pointer", 24, "Advance right pointer") });
      }
      output += 1;
      emit(events, { type: "SET_VARIABLE", name: "writePointer", value: output, frameId: currentFrame.id, source: source("compare-left-and-right", "move-output-pointer", 26, "Advance output pointer") });
    }

    if (left > middle) {
      emit(events, { type: "SET_VARIABLE", name: "exhaustedSide", value: "left", frameId: currentFrame.id, source: source("drain-right-remainder", "drain-right-remainder", 31, "Left exhausted") });
    }
    while (left <= middle) {
      const leftValue = valueAt(values, left);
      buffer[output] = leftValue;
      emit(events, {
        type: "COPY_VALUE",
        from: { collection: "values", index: left },
        to: { collection: "buffer", index: output },
        value: leftValue,
        previousValue: null,
        source: source("drain-left-remainder", "drain-left-remainder", 28, "Drain left remainder"),
        education: {
          explanation: "The right half is exhausted.",
          reason: "Remaining left-side values are already ordered and can be copied directly.",
          concept: "remainder copy",
        },
      });
      left += 1;
      output += 1;
    }
    if (right > end) {
      emit(events, { type: "SET_VARIABLE", name: "exhaustedSide", value: "right", frameId: currentFrame.id, source: source("drain-left-remainder", "drain-left-remainder", 28, "Right exhausted") });
    }
    while (right <= end) {
      const rightValue = valueAt(values, right);
      buffer[output] = rightValue;
      emit(events, {
        type: "COPY_VALUE",
        from: { collection: "values", index: right },
        to: { collection: "buffer", index: output },
        value: rightValue,
        previousValue: null,
        source: source("drain-right-remainder", "drain-right-remainder", 31, "Drain right remainder"),
        education: {
          explanation: "The left half is exhausted.",
          reason: "Remaining right-side values are already ordered and can be copied directly.",
          concept: "remainder copy",
        },
      });
      right += 1;
      output += 1;
    }

    for (let index = start; index <= end; index += 1) {
      const previousValue = valueAt(values, index);
      const nextValue = buffer[index];
      if (nextValue === null || nextValue === undefined) throw new Error("Merge buffer missing value.");
      values[index] = nextValue;
      emit(events, {
        type: "COPY_VALUE",
        from: { collection: "buffer", index },
        to: { collection: "values", index },
        value: nextValue,
        previousValue,
        source: source("write-merged-range", "write-merged-range", 34, "Write merged value back"),
        education: {
          explanation: `The merged value ${nextValue} replaces index ${index}.`,
          reason: `The completed temporary output is written back over indices ${start} through ${end}.`,
          concept: "write back",
        },
      });
    }
    emit(events, {
      type: "MARK_RANGE",
      start,
      end,
      label: "merged range",
      role: "completed",
      frameId: currentFrame.id,
      source: source("return-range", "return-range", 36, "Return merged range"),
      education: {
        explanation: `Indices ${start} through ${end} are now sorted and return to the caller.`,
        reason: "The caller can treat this range as one sorted half.",
        concept: "return sorted range",
      },
    });
  };

  if (values.length > 0) {
    sortWithTrace(0, values.length - 1, 1);
  }
  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: [...values],
    source: source("return-result", "return-result", 3, "Return sorted result"),
    education: {
      explanation: "Sorting complete.",
      reason: "The root range has been divided, recursively sorted, merged, and returned.",
      concept: "termination",
    },
  });
  return events;
}

export function createMergeSortExecutionTrace(
  input: readonly number[] | Readonly<NumericArrayInput>,
): AlgorithmExecutionTrace<NumericArrayInput, readonly number[], MergeSortSnapshot, MergeSortEvent> {
  const inputValues: readonly number[] = Array.isArray(input)
    ? input
    : (input as Readonly<NumericArrayInput>).values;
  const normalizedInput = { values: [...inputValues] };
  const initialSnapshot = createMergeSortSnapshot(normalizedInput.values);
  const events = mergeSortEvents(normalizedInput);
  const finalSnapshot = events.reduce(mergeSortSnapshotReducer, initialSnapshot);
  validateTrace(initialSnapshot, events, finalSnapshot, mergeSortSnapshotReducer);
  return {
    executionId: `merge-sort:${normalizedInput.values.join(",")}`,
    algorithmId: mergeSortMetadata.algorithmId,
    algorithmVersion: mergeSortMetadata.algorithmVersion,
    input: normalizedInput,
    initialSnapshot,
    events,
    finalSnapshot,
    result: finalSnapshot.values,
    metadata: { eventCount: events.length },
  };
}

function block(id: string, language: AlgorithmSourceBlock["language"], title: string, lines: AlgorithmSourceBlock["lines"]): AlgorithmSourceBlock {
  return { id, language, title, lines };
}

export const mergeSortSourceBlocks: readonly AlgorithmSourceBlock[] = [
  block(sourceBlockIds.pseudocode, "pseudocode", "Merge Sort Pseudocode", [
    { id: "copy-input", lineNumber: 1, code: "copy the input values", indentation: 0 },
    { id: "create-buffer", lineNumber: 2, code: "create one temporary buffer", indentation: 0 },
    { id: "return-result", lineNumber: 3, code: "return the sorted copy", indentation: 0 },
    { id: "enter-range", lineNumber: 4, code: "function sort range(start, end)", indentation: 0 },
    { id: "check-base-case", lineNumber: 5, code: "if start is greater than or equal to end", indentation: 1 },
    { id: "return-base-range", lineNumber: 6, code: "return this already sorted range", indentation: 2 },
    { id: "blank-1", lineNumber: 7, code: "", indentation: 0 },
    { id: "calculate-middle", lineNumber: 8, code: "middle = floor((start + end) / 2)", indentation: 1 },
    { id: "left-range", lineNumber: 9, code: "left range is start through middle", indentation: 1 },
    { id: "right-range", lineNumber: 10, code: "right range is middle + 1 through end", indentation: 1 },
    { id: "call-left-half", lineNumber: 11, code: "sort range(start, middle)", indentation: 1 },
    { id: "call-right-half", lineNumber: 12, code: "sort range(middle + 1, end)", indentation: 1 },
    { id: "blank-2", lineNumber: 13, code: "", indentation: 0 },
    { id: "merge-function", lineNumber: 14, code: "merge the two sorted ranges", indentation: 1 },
    { id: "left-pointer", lineNumber: 15, code: "left = start", indentation: 2 },
    { id: "right-pointer", lineNumber: 16, code: "right = middle + 1", indentation: 2 },
    { id: "output-pointer", lineNumber: 17, code: "output = start", indentation: 2 },
    { id: "blank-3", lineNumber: 18, code: "", indentation: 0 },
    { id: "compare-left-and-right", lineNumber: 19, code: "while left and right both have values, compare them", indentation: 2 },
    { id: "copy-left-value", lineNumber: 20, code: "if left value <= right value, copy left value", indentation: 3 },
    { id: "move-left-pointer", lineNumber: 21, code: "move left pointer", indentation: 4 },
    { id: "else", lineNumber: 22, code: "otherwise", indentation: 3 },
    { id: "copy-right-value", lineNumber: 23, code: "copy right value", indentation: 4 },
    { id: "move-right-pointer", lineNumber: 24, code: "move right pointer", indentation: 4 },
    { id: "blank-4", lineNumber: 25, code: "", indentation: 0 },
    { id: "move-output-pointer", lineNumber: 26, code: "move output pointer", indentation: 3 },
    { id: "blank-5", lineNumber: 27, code: "", indentation: 0 },
    { id: "drain-left-remainder", lineNumber: 28, code: "copy remaining left values", indentation: 2 },
    { id: "blank-6", lineNumber: 29, code: "", indentation: 0 },
    { id: "drain-right-remainder", lineNumber: 31, code: "copy remaining right values", indentation: 2 },
    { id: "blank-7", lineNumber: 33, code: "", indentation: 0 },
    { id: "write-merged-range", lineNumber: 34, code: "copy the merged output back into values", indentation: 2 },
    { id: "blank-8", lineNumber: 35, code: "", indentation: 0 },
    { id: "return-range", lineNumber: 36, code: "return the sorted range", indentation: 1 },
  ]),
  block(sourceBlockIds.typescript, "typescript", "Merge Sort TypeScript", [
    { id: "function", lineNumber: 1, code: "export function mergeSort(input: readonly number[]): number[] {", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
    { id: "create-buffer", lineNumber: 3, code: "const buffer = new Array<number>(values.length);", indentation: 1 },
    { id: "call-root", lineNumber: 4, code: "sortRange(values, buffer, 0, values.length - 1);", indentation: 1 },
    { id: "return-result", lineNumber: 5, code: "return values;", indentation: 1 },
    { id: "close-function", lineNumber: 6, code: "}", indentation: 0 },
    { id: "sort-function", lineNumber: 8, code: "function sortRange(values, buffer, start, end): void {", indentation: 0 },
    { id: "check-base-case", lineNumber: 9, code: "if (start >= end) return;", indentation: 1 },
    { id: "calculate-middle", lineNumber: 10, code: "const middle = Math.floor((start + end) / 2);", indentation: 1 },
    { id: "call-left-half", lineNumber: 11, code: "sortRange(values, buffer, start, middle);", indentation: 1 },
    { id: "call-right-half", lineNumber: 12, code: "sortRange(values, buffer, middle + 1, end);", indentation: 1 },
    { id: "merge-function", lineNumber: 13, code: "mergeRanges(values, buffer, start, middle, end);", indentation: 1 },
    { id: "return-range", lineNumber: 14, code: "}", indentation: 0 },
    { id: "left-pointer", lineNumber: 17, code: "let left = start;", indentation: 1 },
    { id: "right-pointer", lineNumber: 18, code: "let right = middle + 1;", indentation: 1 },
    { id: "output-pointer", lineNumber: 19, code: "let output = start;", indentation: 1 },
    { id: "compare-left-and-right", lineNumber: 21, code: "while (left <= middle && right <= end) {", indentation: 1 },
    { id: "copy-left-value", lineNumber: 22, code: "if (values[left] <= values[right]) buffer[output] = values[left];", indentation: 2 },
    { id: "copy-right-value", lineNumber: 23, code: "else buffer[output] = values[right];", indentation: 2 },
    { id: "drain-left-remainder", lineNumber: 26, code: "while (left <= middle) buffer[output++] = values[left++];", indentation: 1 },
    { id: "drain-right-remainder", lineNumber: 27, code: "while (right <= end) buffer[output++] = values[right++];", indentation: 1 },
    { id: "write-merged-range", lineNumber: 29, code: "for (let index = start; index <= end; index += 1) values[index] = buffer[index];", indentation: 1 },
  ]),
  block(sourceBlockIds.javascript, "javascript", "Merge Sort JavaScript", [
    { id: "function", lineNumber: 1, code: "function mergeSort(input) {", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
    { id: "create-buffer", lineNumber: 3, code: "const buffer = new Array(values.length);", indentation: 1 },
    { id: "call-root", lineNumber: 4, code: "sortRange(values, buffer, 0, values.length - 1);", indentation: 1 },
    { id: "return-result", lineNumber: 5, code: "return values;", indentation: 1 },
    { id: "check-base-case", lineNumber: 9, code: "if (start >= end) return;", indentation: 1 },
    { id: "calculate-middle", lineNumber: 10, code: "const middle = Math.floor((start + end) / 2);", indentation: 1 },
    { id: "call-left-half", lineNumber: 11, code: "sortRange(values, buffer, start, middle);", indentation: 1 },
    { id: "call-right-half", lineNumber: 12, code: "sortRange(values, buffer, middle + 1, end);", indentation: 1 },
    { id: "merge-function", lineNumber: 13, code: "mergeRanges(values, buffer, start, middle, end);", indentation: 1 },
    { id: "left-pointer", lineNumber: 17, code: "let left = start;", indentation: 1 },
    { id: "right-pointer", lineNumber: 18, code: "let right = middle + 1;", indentation: 1 },
    { id: "output-pointer", lineNumber: 19, code: "let output = start;", indentation: 1 },
    { id: "compare-left-and-right", lineNumber: 21, code: "while (left <= middle && right <= end) {", indentation: 1 },
    { id: "copy-left-value", lineNumber: 22, code: "if (values[left] <= values[right]) buffer[output] = values[left];", indentation: 2 },
    { id: "copy-right-value", lineNumber: 23, code: "else buffer[output] = values[right];", indentation: 2 },
    { id: "drain-left-remainder", lineNumber: 26, code: "while (left <= middle) buffer[output++] = values[left++];", indentation: 1 },
    { id: "drain-right-remainder", lineNumber: 27, code: "while (right <= end) buffer[output++] = values[right++];", indentation: 1 },
    { id: "write-merged-range", lineNumber: 29, code: "for (let index = start; index <= end; index += 1) values[index] = buffer[index];", indentation: 1 },
  ]),
  block(sourceBlockIds.python, "python", "Merge Sort Python", [
    { id: "function", lineNumber: 1, code: "def merge_sort(input_values):", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "values = list(input_values)", indentation: 1 },
    { id: "create-buffer", lineNumber: 3, code: "buffer = [0] * len(values)", indentation: 1 },
    { id: "call-root", lineNumber: 4, code: "_sort_range(values, buffer, 0, len(values) - 1)", indentation: 1 },
    { id: "return-result", lineNumber: 5, code: "return values", indentation: 1 },
    { id: "check-base-case", lineNumber: 9, code: "if start >= end:", indentation: 1 },
    { id: "return-range", lineNumber: 10, code: "return", indentation: 2 },
    { id: "calculate-middle", lineNumber: 12, code: "middle = (start + end) // 2", indentation: 1 },
    { id: "call-left-half", lineNumber: 13, code: "_sort_range(values, buffer, start, middle)", indentation: 1 },
    { id: "call-right-half", lineNumber: 14, code: "_sort_range(values, buffer, middle + 1, end)", indentation: 1 },
    { id: "merge-function", lineNumber: 15, code: "_merge_ranges(values, buffer, start, middle, end)", indentation: 1 },
    { id: "left-pointer", lineNumber: 18, code: "left = start", indentation: 1 },
    { id: "right-pointer", lineNumber: 19, code: "right = middle + 1", indentation: 1 },
    { id: "output-pointer", lineNumber: 20, code: "output = start", indentation: 1 },
    { id: "compare-left-and-right", lineNumber: 22, code: "while left <= middle and right <= end:", indentation: 1 },
    { id: "copy-left-value", lineNumber: 23, code: "if values[left] <= values[right]: buffer[output] = values[left]", indentation: 2 },
    { id: "copy-right-value", lineNumber: 24, code: "else: buffer[output] = values[right]", indentation: 2 },
    { id: "drain-left-remainder", lineNumber: 27, code: "while left <= middle: copy left value", indentation: 1 },
    { id: "drain-right-remainder", lineNumber: 28, code: "while right <= end: copy right value", indentation: 1 },
    { id: "write-merged-range", lineNumber: 30, code: "for index in range(start, end + 1): values[index] = buffer[index]", indentation: 1 },
  ]),
  block(sourceBlockIds.java, "java", "Merge Sort Java", [
    { id: "function", lineNumber: 1, code: "public static int[] mergeSort(int[] input) {", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "int[] values = input.clone();", indentation: 1 },
    { id: "create-buffer", lineNumber: 3, code: "int[] buffer = new int[values.length];", indentation: 1 },
    { id: "call-root", lineNumber: 4, code: "sortRange(values, buffer, 0, values.length - 1);", indentation: 1 },
    { id: "return-result", lineNumber: 5, code: "return values;", indentation: 1 },
    { id: "check-base-case", lineNumber: 9, code: "if (start >= end) return;", indentation: 1 },
    { id: "calculate-middle", lineNumber: 10, code: "int middle = (start + end) / 2;", indentation: 1 },
    { id: "call-left-half", lineNumber: 11, code: "sortRange(values, buffer, start, middle);", indentation: 1 },
    { id: "call-right-half", lineNumber: 12, code: "sortRange(values, buffer, middle + 1, end);", indentation: 1 },
    { id: "merge-function", lineNumber: 13, code: "mergeRanges(values, buffer, start, middle, end);", indentation: 1 },
    { id: "left-pointer", lineNumber: 17, code: "int left = start;", indentation: 1 },
    { id: "right-pointer", lineNumber: 18, code: "int right = middle + 1;", indentation: 1 },
    { id: "output-pointer", lineNumber: 19, code: "int output = start;", indentation: 1 },
    { id: "compare-left-and-right", lineNumber: 21, code: "while (left <= middle && right <= end) {", indentation: 1 },
    { id: "copy-left-value", lineNumber: 22, code: "if (values[left] <= values[right]) buffer[output] = values[left];", indentation: 2 },
    { id: "copy-right-value", lineNumber: 23, code: "else buffer[output] = values[right];", indentation: 2 },
    { id: "drain-left-remainder", lineNumber: 26, code: "while (left <= middle) buffer[output++] = values[left++];", indentation: 1 },
    { id: "drain-right-remainder", lineNumber: 27, code: "while (right <= end) buffer[output++] = values[right++];", indentation: 1 },
    { id: "write-merged-range", lineNumber: 29, code: "for (int index = start; index <= end; index++) values[index] = buffer[index];", indentation: 1 },
  ]),
];

function refs(semanticStepId: (typeof mergeSortSemanticSteps)[number], fallbackLabel: string, lineIds: readonly string[]): SemanticSourceReference {
  return {
    semanticStepId,
    fallbackLabel,
    references: mergeSortSourceBlocks.map((block) => {
      const available = new Set(block.lines.map((line) => line.id));
      const filtered = lineIds.filter((lineId) => available.has(lineId));
      return {
        blockId: block.id,
        lineIds: filtered.length > 0 ? filtered : [block.lines[0]?.id ?? "function"],
      };
    }),
  };
}

export const mergeSortSemanticSourceMap: readonly SemanticSourceReference[] = [
  refs("copy-input", "Copy input", ["copy-input"]),
  refs("create-buffer", "Create buffer", ["create-buffer"]),
  refs("enter-range", "Open a subproblem", ["enter-range", "function", "sort-function"]),
  refs("check-base-case", "Check base case", ["check-base-case"]),
  refs("calculate-middle", "Divide range", ["calculate-middle", "left-range", "right-range"]),
  refs("call-left-half", "Sort left half", ["call-left-half"]),
  refs("resume-after-left", "Resume after left", ["call-left-half"]),
  refs("call-right-half", "Sort right half", ["call-right-half"]),
  refs("resume-after-right", "Resume after right", ["call-right-half"]),
  refs("initialize-merge-pointers", "Initialize merge pointers", ["merge-function", "left-pointer", "right-pointer", "output-pointer"]),
  refs("compare-left-and-right", "Compare merge values", ["compare-left-and-right"]),
  refs("copy-left-value", "Copy left value", ["copy-left-value"]),
  refs("copy-right-value", "Copy right value", ["copy-right-value"]),
  refs("drain-left-remainder", "Copy remaining left values", ["drain-left-remainder"]),
  refs("drain-right-remainder", "Copy remaining right values", ["drain-right-remainder"]),
  refs("write-merged-range", "Write merged range", ["write-merged-range"]),
  refs("return-range", "Return sorted range", ["return-range"]),
  refs("return-result", "Return result", ["return-result"]),
];

export const mergeSortSortingMetadata: SortingAlgorithmMetadata = {
  id: mergeSortMetadata.algorithmId,
  name: "Merge Sort",
  shortDescription: "Divide the input recursively, then merge sorted halves.",
  family: "DIVIDE_AND_CONQUER",
  stable: true,
  inPlace: false,
  adaptive: false,
  comparisonBased: true,
  complexity: mergeSortComplexity,
  commonUseCases: ["Large arrays", "Stable sorting", "Teaching divide-and-conquer"],
  majorWeaknesses: ["Requires linear auxiliary storage", "More overhead than simple sorts for tiny arrays"],
  prerequisiteConcepts: ["arrays", "recursion", "call stack", "range boundaries", "comparisons"],
};

export function generateMergeSortPredictionQuestions(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], MergeSortSnapshot, MergeSortEvent>,
): readonly PredictionQuestion[] {
  const firstSplit = trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "middle");
  const baseCase = trace.events.find((event) => event.type === "MARK_RANGE" && event.label === "base case");
  const firstCompare = trace.events.find((event) => event.type === "COMPARE_VALUES");
  const rootMerge = [...trace.events].reverse().find(
    (event) => event.type === "PHASE_CHANGED" && event.phase === "preparing-merge",
  );
  const questions: PredictionQuestion[] = [];
  if (firstSplit?.type === "SET_VARIABLE") {
    questions.push({
      id: `${trace.executionId}:beginning:midpoint`,
      type: "STATE_REASONING",
      checkpointPosition: "beginning",
      prompt: "Where will this range be divided?",
      triggerSequence: firstSplit.sequence,
      options: [
        { id: `middle-${firstSplit.value}`, label: `At midpoint ${String(firstSplit.value)}` },
        { id: "middle-end", label: "At the final index" },
        { id: "middle-zero", label: "Always at index 0" },
      ],
      correctOptionId: `middle-${firstSplit.value}`,
      explanation: "Merge Sort uses floor((start + end) / 2) and keeps inclusive ranges.",
    });
  }
  if (baseCase) {
    questions.push({
      id: `${trace.executionId}:middle-a:base-case`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-a",
      prompt: "Will this range split again?",
      triggerSequence: baseCase.sequence,
      options: [
        { id: "no", label: "No, one value is already sorted" },
        { id: "yes", label: "Yes, every range must split twice" },
      ],
      correctOptionId: "no",
      explanation: "A one-value range is the base case, so it returns immediately.",
    });
  }
  if (firstCompare?.type === "COMPARE_VALUES") {
    const [left, right] = firstCompare.values;
    questions.push({
      id: `${trace.executionId}:middle-b:merge-choice`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-b",
      prompt: "Which value will be copied into the output next?",
      triggerSequence: firstCompare.sequence,
      options: [
        { id: `value-${Math.min(left, right)}`, label: String(Math.min(left, right)) },
        { id: `value-${Math.max(left, right)}`, label: String(Math.max(left, right)) },
      ],
      correctOptionId: left <= right ? `value-${left}` : `value-${right}`,
      explanation: "The smaller current value is copied to the temporary output; ties come from the left.",
    });
  }
  if (rootMerge) {
    questions.push({
      id: `${trace.executionId}:ending:final-merge`,
      type: "STATE_REASONING",
      checkpointPosition: "ending",
      prompt: "Which two sorted ranges are combined in the final step?",
      triggerSequence: rootMerge.sequence,
      options: [
        { id: "halves", label: "The sorted left half and sorted right half" },
        { id: "neighbors", label: "Only the first two adjacent values" },
        { id: "unsorted", label: "Two unsorted halves" },
      ],
      correctOptionId: "halves",
      explanation: "The root merge happens after both recursive halves have returned sorted ranges.",
    });
  }
  return questions;
}

export const mergeSortDefinition: AlgorithmDefinition<
  NumericArrayInput,
  readonly number[],
  MergeSortEvent,
  MergeSortSnapshot
> = {
  id: mergeSortMetadata.algorithmId,
  version: mergeSortMetadata.algorithmVersion,
  category: "sorting",
  name: mergeSortSortingMetadata.name,
  description: mergeSortSortingMetadata.shortDescription,
  input: {
    defaultInput: defaultSortingInput,
    validate: validateNumericArrayInput,
  },
  execute: createMergeSortExecutionTrace,
  reducer: mergeSortSnapshotReducer,
  createInitialSnapshot: (input) => createMergeSortSnapshot(input.values),
  metadata: {
    concepts: mergeSortSortingMetadata.prerequisiteConcepts,
    complexity: mergeSortComplexity,
    sourceBlocks: mergeSortSourceBlocks,
    semanticSourceMap: mergeSortSemanticSourceMap,
  },
};

export const mergeSortLesson: AlgorithmLesson = {
  id: "merge-sort-lesson",
  algorithmId: mergeSortMetadata.algorithmId,
  title: "Merge Sort",
  summary: "Divide each range, recursively sort both halves, then merge the sorted halves back together.",
  learningObjectives: [
    "Explain divide, recursively sort, merge, and return.",
    "Distinguish the active call stack from the complete recursion tree.",
    "Trace merge pointers, temporary writes, and write-back into the working array.",
    "Explain why balanced recursive levels produce O(n log n) time.",
  ],
  prerequisites: ["arrays", "recursion", "call stack", "range boundaries"],
  intuition: {
    title: "The big idea",
    body: [
      "Merge Sort does not sort the entire array directly. It reduces the problem until every subarray contains at most one value, then combines those already-sorted pieces.",
    ],
  },
  mechanics: {
    title: "How splitting and merging work",
    body: [
      "Each call owns an inclusive start-through-end range.",
      "A one-value range is already sorted and returns immediately.",
      "The left half is recursively sorted before the right half.",
      "Merging compares the current left and right values and copies the smaller value into temporary output.",
      "After a merge finishes, the temporary output is written back to the same range in the working array.",
    ],
  },
  interviewReasoning: {
    title: "Why it scales",
    body: [
      "At each recursion level, all merge work across the level totals O(n), and there are about log2(n) levels.",
      "Bubble, Selection, and Insertion Sort perform quadratic work on many inputs. Merge Sort uses extra memory to achieve consistent O(n log n) time.",
    ],
  },
  sourceBlocks: mergeSortSourceBlocks,
  sourceMap: mergeSortSemanticSourceMap,
  complexity: {
    summary: "Every level merges all values once, and balanced splitting creates about log2(n) merge levels.",
    ...mergeSortComplexity,
  },
  commonMistakes: [
    { id: "base-case", title: "Incorrect base-case boundary", correction: "With inclusive ranges, stop when start >= end." },
    { id: "range-style", title: "Mixing range conventions", correction: "Use inclusive start and inclusive end everywhere." },
    { id: "right-half", title: "Forgetting middle + 1", correction: "The right half starts at middle + 1." },
    { id: "early-merge", title: "Merging too early", correction: "Merge only after both recursive calls return." },
    { id: "remainder", title: "Failing to copy remaining values", correction: "Drain whichever half still contains values." },
    { id: "write-back", title: "Forgetting write-back", correction: "Copy the buffer back into the working array range." },
    { id: "stability", title: "Using < instead of <=", correction: "Choose the left equal value first to preserve stability." },
    { id: "in-place", title: "Claiming in-place sorting", correction: "This implementation uses O(n) auxiliary storage." },
  ],
  predictions: [],
  reviewQuestions: [
    {
      id: "stack-vs-tree",
      prompt: "How is the call stack different from the recursion tree?",
      answer: "The call stack is the current unfinished active path. The recursion tree shows every subproblem created during the whole run.",
    },
  ],
};
