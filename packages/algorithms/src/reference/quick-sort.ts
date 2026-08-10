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
import type { PredictionQuestion } from "../sorting/prediction-runtime";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "../sorting/source";

export const quickSortMetadata = {
  algorithmId: "quick-sort",
  algorithmVersion: "1.7.0",
} as const;

export const quickSortComplexity = {
  best: { class: "O(n log n)", label: "balanced partitioning" },
  average: { class: "O(n log n)", label: "expected balanced-enough partitions" },
  worst: { class: "O(n^2)", label: "highly uneven partitioning" },
  space: {
    class: "O(n)",
    label: "worst-case recursive call stack",
    note: "This Lomuto lesson sorts a working copy in place and uses the final range element as the pivot.",
  },
} as const;

export type QuickSortCounters = {
  functionCalls: number;
  baseCaseChecks: number;
  partitions: number;
  pivotSelections: number;
  pivotComparisons: number;
  swaps: number;
  pivotPlacements: number;
  finalizedPivots: number;
  maximumRecursionDepth: number;
  traceSteps: number;
};

export type QuickSortFrameLocals = {
  start: number;
  end: number;
  pivotIndex?: number;
  pivotValue?: number;
  boundaryIndex?: number;
  scanIndex?: number;
  finalPivotIndex?: number;
  leftComplete?: boolean;
  rightComplete?: boolean;
  phase?: string;
};

export type QuickSortTreeNode = {
  id: string;
  frameId: string;
  start: number;
  end: number;
  depth: number;
  parentFrameId: string | null;
  pivotValue: number | null;
  finalPivotIndex: number | null;
  status: "active" | "partitioning" | "waiting-for-left" | "waiting-for-right" | "base-case" | "partitioned" | "completed";
};

export type QuickSortSnapshot = {
  values: readonly number[];
  frames: readonly CallStackFrame[];
  activeFrameId: string | null;
  activeRange: { start: number; end: number } | null;
  leftRange: { start: number; end: number } | null;
  rightRange: { start: number; end: number } | null;
  partition: {
    pivotIndex: number | null;
    pivotValue: number | null;
    boundaryIndex: number | null;
    scanIndex: number | null;
    finalPivotIndex: number | null;
    comparedIndex: number | null;
  };
  recentSwap: { left: number; right: number; self: boolean } | null;
  finalizedPivotIndices: readonly number[];
  treeNodes: readonly QuickSortTreeNode[];
  maximumDepth: number;
  phase: string;
  counters: QuickSortCounters;
  status: "idle" | "running" | "completed";
};

type QuickSortEvent = AlgorithmEvent;
type QuickSortEventDraft = QuickSortEvent extends infer TEvent
  ? TEvent extends QuickSortEvent
    ? Omit<TEvent, "id" | "sequence">
    : never
  : never;

const sourceBlockIds = {
  pseudocode: "quick-sort-pseudocode",
  typescript: "quick-sort-typescript",
  javascript: "quick-sort-javascript",
  python: "quick-sort-python",
  java: "quick-sort-java",
} as const;

export const quickSortSemanticSteps = [
  "copy-input",
  "call-root",
  "enter-range",
  "check-base-case",
  "choose-pivot",
  "initialize-partition",
  "scan-value",
  "compare-to-pivot",
  "expand-lower-partition",
  "swap-into-lower-partition",
  "keep-upper-region",
  "place-pivot",
  "partition-complete",
  "sort-left-partition",
  "resume-after-left",
  "sort-right-partition",
  "return-range",
  "return-result",
] as const;

function eventId(sequence: number): string {
  return createStableId("quick", sequence);
}

function emit(events: QuickSortEvent[], event: QuickSortEventDraft): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as QuickSortEvent);
}

function source(
  semanticStepId: (typeof quickSortSemanticSteps)[number],
  lineId: string,
  line: number,
  label: string,
) {
  return { semanticStepId, blockId: sourceBlockIds.pseudocode, lineId, line, label };
}

function frameId(start: number, end: number, depth: number): string {
  return `quick-sort-${start}-${end}-depth-${depth}`;
}

function createFrame(start: number, end: number, depth: number, callerFrameId?: string): CallStackFrame {
  return {
    id: frameId(start, end, depth),
    functionName: "quickSortRange",
    depth,
    status: "active",
    parameters: { start, end },
    locals: { start, end, phase: "entering-range" } satisfies QuickSortFrameLocals,
    ...(callerFrameId ? { callerFrameId } : {}),
  };
}

function valueAt(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new Error(`Missing Quick Sort value at index ${index}.`);
  }
  return value;
}

export function quickSort(input: readonly number[]): number[] {
  const values = [...input];
  quickSortRange(values, 0, values.length - 1);
  return values;
}

function quickSortRange(values: number[], start: number, end: number): void {
  if (start >= end) return;
  const pivotIndex = partition(values, start, end);
  quickSortRange(values, start, pivotIndex - 1);
  quickSortRange(values, pivotIndex + 1, end);
}

function partition(values: number[], start: number, end: number): number {
  const pivot = values[end] as number;
  let boundary = start - 1;
  for (let scan = start; scan < end; scan += 1) {
    if ((values[scan] as number) <= pivot) {
      boundary += 1;
      if (boundary !== scan) {
        [values[boundary], values[scan]] = [values[scan] as number, values[boundary] as number];
      }
    }
  }
  const pivotPosition = boundary + 1;
  if (pivotPosition !== end) {
    [values[pivotPosition], values[end]] = [values[end] as number, values[pivotPosition] as number];
  }
  return pivotPosition;
}

export function createQuickSortSnapshot(values: readonly number[]): QuickSortSnapshot {
  return {
    values: [...values],
    frames: [],
    activeFrameId: null,
    activeRange: null,
    leftRange: null,
    rightRange: null,
    partition: {
      pivotIndex: null,
      pivotValue: null,
      boundaryIndex: null,
      scanIndex: null,
      finalPivotIndex: null,
      comparedIndex: null,
    },
    recentSwap: null,
    finalizedPivotIndices: [],
    treeNodes: [],
    maximumDepth: 0,
    phase: "initial",
    counters: {
      functionCalls: 0,
      baseCaseChecks: 0,
      partitions: 0,
      pivotSelections: 0,
      pivotComparisons: 0,
      swaps: 0,
      pivotPlacements: 0,
      finalizedPivots: 0,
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
  id: string,
  updater: (frame: CallStackFrame) => CallStackFrame,
): readonly CallStackFrame[] {
  return frames.map((frame) => (frame.id === id ? updater(frame) : frame));
}

function rangeFromFrame(frame: CallStackFrame | undefined): { start: number; end: number } | null {
  const start = frame?.parameters.start;
  const end = frame?.parameters.end;
  return typeof start === "number" && typeof end === "number" ? { start, end } : null;
}

function setNode(
  nodes: readonly QuickSortTreeNode[],
  frameId: string,
  update: Partial<QuickSortTreeNode>,
): readonly QuickSortTreeNode[] {
  return nodes.map((node) => (node.frameId === frameId ? { ...node, ...update } : node));
}

export function quickSortSnapshotReducer(
  snapshot: Readonly<QuickSortSnapshot>,
  event: QuickSortEvent,
): QuickSortSnapshot {
  const counters = { ...snapshot.counters, traceSteps: event.sequence + 1 };
  switch (event.type) {
    case "PHASE_CHANGED":
      return {
        ...snapshot,
        phase: event.phase,
        recentSwap: null,
        counters: {
          ...counters,
          baseCaseChecks:
            event.phase === "checking-base-case"
              ? snapshot.counters.baseCaseChecks + 1
              : snapshot.counters.baseCaseChecks,
          partitions:
            event.phase === "initializing-partition"
              ? snapshot.counters.partitions + 1
              : snapshot.counters.partitions,
        },
        status: "running",
      };
    case "MARK_RANGE": {
      if (event.role === "frame") {
        const frame: CallStackFrame = {
          id: event.frameId ?? `${event.start}-${event.end}`,
          functionName: "quickSortRange",
          depth: event.depth ?? 1,
          status: "active",
          parameters: { start: event.start, end: event.end },
          locals: { start: event.start, end: event.end, phase: "entering-range" },
          ...(event.parentFrameId ? { callerFrameId: event.parentFrameId } : {}),
        };
        const node: QuickSortTreeNode = {
          id: `${frame.id}-node`,
          frameId: frame.id,
          start: event.start,
          end: event.end,
          depth: frame.depth,
          parentFrameId: event.parentFrameId ?? null,
          pivotValue: null,
          finalPivotIndex: null,
          status: "active",
        };
        return {
          ...snapshot,
          activeRange: { start: event.start, end: event.end },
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
      if (event.role === "left-partition") {
        return { ...snapshot, leftRange: { start: event.start, end: event.end }, counters, status: "running" };
      }
      if (event.role === "right-partition") {
        return { ...snapshot, rightRange: { start: event.start, end: event.end }, counters, status: "running" };
      }
      if (event.role === "finalized-pivot") {
        return {
          ...snapshot,
          partition: { ...snapshot.partition, finalPivotIndex: event.start },
          finalizedPivotIndices: [...new Set([...snapshot.finalizedPivotIndices, event.start])],
          treeNodes: event.frameId
            ? setNode(snapshot.treeNodes, event.frameId, {
                status: "partitioned",
                finalPivotIndex: event.start,
                pivotValue: snapshot.partition.pivotValue,
              })
            : snapshot.treeNodes,
          counters: {
            ...counters,
            finalizedPivots: snapshot.counters.finalizedPivots + 1,
          },
          status: "running",
        };
      }
      if (event.role === "completed" || event.role === "base-case") {
        const remainingFrames = event.frameId
          ? snapshot.frames.filter((frame) => frame.id !== event.frameId)
          : snapshot.frames;
        const activeFrame = remainingFrames.at(-1);
        return {
          ...snapshot,
          frames: activeFrame ? activeOnly(remainingFrames, activeFrame.id) : remainingFrames,
          activeFrameId: activeFrame?.id ?? null,
          activeRange: rangeFromFrame(activeFrame),
          treeNodes: event.frameId
            ? setNode(snapshot.treeNodes, event.frameId, { status: event.role === "base-case" ? "base-case" : "completed" })
            : snapshot.treeNodes,
          counters,
          status: "running",
        };
      }
      return { ...snapshot, activeRange: { start: event.start, end: event.end }, counters, status: "running" };
    }
    case "SET_VARIABLE": {
      const frames = event.frameId
        ? updateFrame(snapshot.frames, event.frameId, (frame) => ({
            ...frame,
            locals: { ...frame.locals, [event.name]: event.value },
          }))
        : snapshot.frames;
      const partitionState = { ...snapshot.partition };
      if (event.name === "pivotIndex") partitionState.pivotIndex = typeof event.value === "number" ? event.value : null;
      if (event.name === "pivotValue") partitionState.pivotValue = typeof event.value === "number" ? event.value : null;
      if (event.name === "boundaryIndex") partitionState.boundaryIndex = typeof event.value === "number" ? event.value : null;
      if (event.name === "scanIndex") partitionState.scanIndex = typeof event.value === "number" ? event.value : null;
      if (event.name === "finalPivotIndex") partitionState.finalPivotIndex = typeof event.value === "number" ? event.value : null;
      return {
        ...snapshot,
        frames,
        partition: partitionState,
        counters: {
          ...counters,
          pivotSelections: snapshot.counters.pivotSelections + (event.name === "pivotIndex" ? 1 : 0),
        },
        status: "running",
      };
    }
    case "COMPARE_VALUES":
      return {
        ...snapshot,
        partition: {
          ...snapshot.partition,
          comparedIndex: event.indices[0],
          scanIndex: event.indices[0],
          pivotIndex: event.indices[1],
          pivotValue: event.values[1],
        },
        counters: { ...counters, pivotComparisons: snapshot.counters.pivotComparisons + 1 },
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
      return {
        ...snapshot,
        values,
        recentSwap: { left, right, self: left === right },
        counters: {
          ...counters,
          swaps: snapshot.counters.swaps + (left === right ? 0 : 1),
          pivotPlacements:
            event.source?.semanticStepId === "place-pivot"
              ? snapshot.counters.pivotPlacements + 1
              : snapshot.counters.pivotPlacements,
        },
        status: "running",
      };
    }
    case "READ_VALUE":
    case "WRITE_VALUE":
    case "COPY_VALUE":
      return { ...snapshot, counters, status: "running" };
    case "EXECUTION_COMPLETED":
      return {
        ...snapshot,
        values: [...event.result],
        frames: [],
        activeFrameId: null,
        activeRange: event.result.length > 0 ? { start: 0, end: event.result.length - 1 } : null,
        partition: {
          pivotIndex: null,
          pivotValue: null,
          boundaryIndex: null,
          scanIndex: null,
          finalPivotIndex: null,
          comparedIndex: null,
        },
        recentSwap: null,
        treeNodes: snapshot.treeNodes.map((node) => ({ ...node, status: "completed" })),
        phase: "completed",
        counters,
        status: "completed",
      };
  }
}

function quickSortEvents(input: Readonly<NumericArrayInput>): readonly QuickSortEvent[] {
  const issues = validateNumericArrayInput(input);
  if (issues.length > 0) throw new Error(issues.map((issue) => issue.message).join(" "));
  const values = [...input.values];
  const events: QuickSortEvent[] = [];

  emit(events, {
    type: "PHASE_CHANGED",
    phase: "copy-input",
    source: source("copy-input", "copy-input", 1, "Copy caller input"),
    education: {
      explanation: "Copy the input before sorting.",
      reason: "Quick Sort rearranges a working copy so caller-owned input is not mutated.",
      concept: "input ownership",
    },
  });

  const sortWithTrace = (start: number, end: number, depth: number, caller?: CallStackFrame): void => {
    const currentFrame = createFrame(start, end, depth, caller?.id);
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "entering-range",
      source: source("enter-range", "enter-range", 4, "Enter range"),
      education: {
        explanation: `Opening a new sorting range for indices ${start} through ${end}.`,
        reason: "Each recursive call owns one inclusive range.",
        concept: "recursive range",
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
        explanation: `Quick Sort is now responsible for indices ${start} through ${end}.`,
        reason: "The finalized pivot will be excluded from child ranges.",
        concept: "range ownership",
      },
    });
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "checking-base-case",
      source: source("check-base-case", "check-base-case", 5, "Check base case"),
      education: {
        explanation: "Checking whether this range needs sorting.",
        reason: "A range with zero or one value requires no partitioning.",
        concept: "base case",
      },
    });
    if (start >= end) {
      emit(events, {
        type: "MARK_RANGE",
        start,
        end,
        label: "base case",
        role: "base-case",
        frameId: currentFrame.id,
        source: source("check-base-case", "check-base-case", 5, "Base case"),
        education: {
          explanation: "This range is already sorted.",
          reason: "A range with zero or one value requires no partitioning.",
          concept: "base case",
        },
      });
      return;
    }

    const pivotIndex = end;
    const pivotValue = valueAt(values, pivotIndex);
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "choosing-pivot",
      source: source("choose-pivot", "choose-pivot", 8, "Choose pivot"),
      education: {
        explanation: `The final value in this range, ${pivotValue}, becomes the pivot.`,
        reason: "This lesson uses a last-element pivot so Lomuto partitioning is easy to trace.",
        concept: "pivot policy",
      },
    });
    emit(events, {
      type: "SET_VARIABLE",
      name: "pivotIndex",
      value: pivotIndex,
      frameId: currentFrame.id,
      source: source("choose-pivot", "choose-pivot", 8, "Record pivot index"),
    });
    emit(events, {
      type: "SET_VARIABLE",
      name: "pivotValue",
      value: pivotValue,
      frameId: currentFrame.id,
      source: source("choose-pivot", "choose-pivot", 8, "Record pivot value"),
    });
    let boundary = start - 1;
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "initializing-partition",
      source: source("initialize-partition", "initialize-boundary", 9, "Initialize boundary"),
      education: {
        explanation: "Starting the lower partition.",
        reason: "No values have been placed on the pivot's left side yet, so the boundary begins before the range.",
        concept: "Lomuto invariant",
      },
    });
    emit(events, {
      type: "SET_VARIABLE",
      name: "boundaryIndex",
      value: boundary,
      frameId: currentFrame.id,
      source: source("initialize-partition", "initialize-boundary", 9, "Set boundary"),
    });

    for (let scan = start; scan < end; scan += 1) {
      emit(events, {
        type: "SET_VARIABLE",
        name: "scanIndex",
        value: scan,
        frameId: currentFrame.id,
        source: source("scan-value", "scan-loop", 11, "Scan next value"),
        education: {
          explanation: `Scanning index ${scan}.`,
          reason: "The scan stops before the pivot index.",
          concept: "scan pointer",
        },
      });
      const scanValue = valueAt(values, scan);
      emit(events, {
        type: "COMPARE_VALUES",
        indices: [scan, pivotIndex],
        values: [scanValue, pivotValue],
        source: source("compare-to-pivot", "compare-to-pivot", 12, "Compare with pivot"),
        education: {
          explanation: `${scanValue} is compared with pivot ${pivotValue}.`,
          reason: "Values less than or equal to the pivot join the lower partition.",
          concept: "partition decision",
        },
      });
      if (scanValue <= pivotValue) {
        boundary += 1;
        emit(events, {
          type: "PHASE_CHANGED",
          phase: "expanding-lower-partition",
          source: source("expand-lower-partition", "advance-boundary", 13, "Advance boundary"),
          education: {
            explanation: `${scanValue} is less than or equal to ${pivotValue}. The boundary moves right.`,
            reason: "The value belongs in the lower partition.",
            concept: "lower partition",
          },
        });
        emit(events, {
          type: "SET_VARIABLE",
          name: "boundaryIndex",
          value: boundary,
          frameId: currentFrame.id,
          source: source("expand-lower-partition", "advance-boundary", 13, "Track boundary"),
        });
        const leftValue = valueAt(values, boundary);
        if (boundary !== scan) {
          emit(events, {
            type: "SWAP_VALUES",
            indices: [boundary, scan],
            valuesBefore: [leftValue, scanValue],
            valuesAfter: [scanValue, leftValue],
            source: source("swap-into-lower-partition", "swap-lower", 14, "Swap into lower partition"),
            education: {
              explanation: `${scanValue} is swapped into the next lower-partition position.`,
              reason: "This keeps every value through the boundary less than or equal to the pivot.",
              concept: "partition swap",
            },
          });
          [values[boundary], values[scan]] = [values[scan] as number, values[boundary] as number];
        } else {
          emit(events, {
            type: "SWAP_VALUES",
            indices: [boundary, scan],
            valuesBefore: [scanValue, scanValue],
            valuesAfter: [scanValue, scanValue],
            source: source("swap-into-lower-partition", "swap-lower", 14, "No movement required"),
            education: {
              explanation: "No movement is required.",
              reason: "The scanned value already occupies the next lower-partition position.",
              concept: "self-swap policy",
            },
          });
        }
      } else {
        emit(events, {
          type: "PHASE_CHANGED",
          phase: "keeping-value-in-upper-region",
          source: source("keep-upper-region", "keep-upper", 16, "Keep upper-region value"),
          education: {
            explanation: `${scanValue} is greater than ${pivotValue}, so the boundary stays where it is.`,
            reason: "This inspected value belongs in the pivot's future right-side region.",
            concept: "upper region",
          },
        });
      }
    }

    const pivotPosition = boundary + 1;
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "placing-pivot",
      source: source("place-pivot", "place-pivot", 18, "Place pivot"),
      education: {
        explanation: "The pivot swaps into the position immediately after the lower partition.",
        reason: "That position is the pivot's final sorted index.",
        concept: "finalized pivot",
      },
    });
    const destinationValue = valueAt(values, pivotPosition);
    emit(events, {
      type: "SWAP_VALUES",
      indices: [pivotPosition, end],
      valuesBefore: [destinationValue, pivotValue],
      valuesAfter: [pivotValue, destinationValue],
      source: source("place-pivot", "place-pivot", 18, "Final pivot placement"),
      education: {
        explanation:
          pivotPosition === end
            ? "The pivot is already immediately after the lower partition."
            : `The pivot moves from index ${end} to index ${pivotPosition}.`,
        reason: "Pivot placement finalizes this one index, but the left and right regions are not fully sorted yet.",
        concept: "final pivot placement",
      },
    });
    if (pivotPosition !== end) {
      [values[pivotPosition], values[end]] = [values[end] as number, values[pivotPosition] as number];
    }
    emit(events, {
      type: "SET_VARIABLE",
      name: "finalPivotIndex",
      value: pivotPosition,
      frameId: currentFrame.id,
      source: source("place-pivot", "return-pivot", 20, "Return pivot position"),
    });
    emit(events, {
      type: "MARK_RANGE",
      start: pivotPosition,
      end: pivotPosition,
      label: "finalized pivot",
      role: "finalized-pivot",
      frameId: currentFrame.id,
      source: source("partition-complete", "return-pivot", 20, "Finalize pivot"),
      education: {
        explanation: "The pivot is finalized.",
        reason: "Every value to the left is less than or equal to the pivot, and every value to the right is greater.",
        concept: "partition complete",
      },
    });
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "partition-complete",
      source: source("partition-complete", "return-pivot", 20, "Partition complete"),
      education: {
        explanation: "The two regions still need recursive sorting.",
        reason: "Partitioned does not mean fully sorted.",
        concept: "partitioned versus sorted",
      },
    });

    const leftStart = start;
    const leftEnd = pivotPosition - 1;
    const rightStart = pivotPosition + 1;
    const rightEnd = end;
    emit(events, {
      type: "MARK_RANGE",
      start: leftStart,
      end: leftEnd,
      label: "left partition",
      role: "left-partition",
      frameId: currentFrame.id,
      source: source("sort-left-partition", "call-left", 24, "Mark left partition"),
    });
    emit(events, {
      type: "PHASE_CHANGED",
      phase: "sorting-left-partition",
      source: source("sort-left-partition", "call-left", 24, "Sort left partition"),
      education: {
        explanation: "Quick Sort now handles the values to the left of the finalized pivot.",
        reason: "The pivot itself is excluded from the recursive child range.",
        concept: "recursive left partition",
      },
    });
    sortWithTrace(leftStart, leftEnd, depth + 1, currentFrame);

    emit(events, {
      type: "PHASE_CHANGED",
      phase: "sorting-right-partition",
      source: source("sort-right-partition", "call-right", 25, "Sort right partition"),
      education: {
        explanation: "The left recursive call has returned. Quick Sort now handles the right side.",
        reason: "The finalized pivot is excluded from this child range too.",
        concept: "recursive right partition",
      },
    });
    emit(events, {
      type: "MARK_RANGE",
      start: rightStart,
      end: rightEnd,
      label: "right partition",
      role: "right-partition",
      frameId: currentFrame.id,
      source: source("sort-right-partition", "call-right", 25, "Mark right partition"),
    });
    sortWithTrace(rightStart, rightEnd, depth + 1, currentFrame);

    emit(events, {
      type: "MARK_RANGE",
      start,
      end,
      label: "completed range",
      role: "completed",
      frameId: currentFrame.id,
      source: source("return-range", "return-range", 26, "Return range"),
      education: {
        explanation: `Indices ${start} through ${end} return sorted.`,
        reason: "Both child partitions have returned.",
        concept: "return flow",
      },
    });
  };

  sortWithTrace(0, values.length - 1, 1);
  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: [...values],
    source: source("return-result", "return-result", 3, "Return sorted copy"),
    education: {
      explanation: "Sorting complete.",
      reason: "Every recursive range has either returned as a base case or placed its pivot and sorted both sides.",
      concept: "completion",
    },
  });
  return events;
}

export function createQuickSortExecutionTrace(
  input: readonly number[] | Readonly<NumericArrayInput> = defaultSortingInput,
): AlgorithmExecutionTrace<NumericArrayInput, readonly number[], QuickSortSnapshot, QuickSortEvent> {
  const inputValues = Array.isArray(input) ? input : (input as Readonly<NumericArrayInput>).values;
  const normalizedInput: NumericArrayInput = { values: [...inputValues] };
  const initialSnapshot = createQuickSortSnapshot(normalizedInput.values);
  const events = quickSortEvents(normalizedInput);
  const finalSnapshot = events.reduce(quickSortSnapshotReducer, initialSnapshot);
  const result = quickSort(normalizedInput.values);
  validateTrace(initialSnapshot, events, finalSnapshot, quickSortSnapshotReducer);
  return {
    executionId: `quick-sort:${normalizedInput.values.join(",")}`,
    algorithmId: quickSortMetadata.algorithmId,
    algorithmVersion: quickSortMetadata.algorithmVersion,
    input: { values: [...normalizedInput.values] },
    initialSnapshot,
    events,
    finalSnapshot,
    result,
    metadata: {
      eventCount: events.length,
    },
  };
}

function block(
  id: string,
  language: AlgorithmSourceBlock["language"],
  title: string,
  lines: AlgorithmSourceBlock["lines"],
): AlgorithmSourceBlock {
  return { id, language, title, lines };
}

export const quickSortSourceBlocks: readonly AlgorithmSourceBlock[] = [
  block(sourceBlockIds.pseudocode, "pseudocode", "Quick Sort Pseudocode", [
    { id: "copy-input", lineNumber: 1, code: "copy input into values", indentation: 0 },
    { id: "call-root", lineNumber: 2, code: "quick sort range(values, 0, values length - 1)", indentation: 0 },
    { id: "return-result", lineNumber: 3, code: "return values", indentation: 0 },
    { id: "enter-range", lineNumber: 4, code: "quick sort range(values, start, end)", indentation: 0 },
    { id: "check-base-case", lineNumber: 5, code: "if start >= end, return", indentation: 1 },
    { id: "choose-pivot", lineNumber: 8, code: "pivot = values[end]", indentation: 1 },
    { id: "initialize-boundary", lineNumber: 9, code: "boundary = start - 1", indentation: 1 },
    { id: "scan-loop", lineNumber: 11, code: "for scan from start to end - 1", indentation: 1 },
    { id: "compare-to-pivot", lineNumber: 12, code: "if values[scan] <= pivot", indentation: 2 },
    { id: "advance-boundary", lineNumber: 13, code: "boundary = boundary + 1", indentation: 3 },
    { id: "swap-lower", lineNumber: 14, code: "swap values[boundary] and values[scan]", indentation: 3 },
    { id: "keep-upper", lineNumber: 16, code: "otherwise leave boundary unchanged", indentation: 2 },
    { id: "place-pivot", lineNumber: 18, code: "swap values[boundary + 1] and values[end]", indentation: 1 },
    { id: "return-pivot", lineNumber: 20, code: "return boundary + 1", indentation: 1 },
    { id: "call-left", lineNumber: 24, code: "quick sort range(values, start, pivot index - 1)", indentation: 1 },
    { id: "call-right", lineNumber: 25, code: "quick sort range(values, pivot index + 1, end)", indentation: 1 },
    { id: "return-range", lineNumber: 26, code: "return sorted range", indentation: 1 },
  ]),
  block(sourceBlockIds.typescript, "typescript", "Quick Sort TypeScript", [
    { id: "function", lineNumber: 1, code: "export function quickSort(input: readonly number[]): number[] {", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
    { id: "call-root", lineNumber: 3, code: "quickSortRange(values, 0, values.length - 1);", indentation: 1 },
    { id: "return-result", lineNumber: 4, code: "return values;", indentation: 1 },
    { id: "sort-function", lineNumber: 7, code: "function quickSortRange(values: number[], start: number, end: number): void {", indentation: 0 },
    { id: "check-base-case", lineNumber: 8, code: "if (start >= end) return;", indentation: 1 },
    { id: "partition-call", lineNumber: 10, code: "const pivotIndex = partition(values, start, end);", indentation: 1 },
    { id: "call-left", lineNumber: 11, code: "quickSortRange(values, start, pivotIndex - 1);", indentation: 1 },
    { id: "call-right", lineNumber: 12, code: "quickSortRange(values, pivotIndex + 1, end);", indentation: 1 },
    { id: "partition-function", lineNumber: 15, code: "function partition(values: number[], start: number, end: number): number {", indentation: 0 },
    { id: "choose-pivot", lineNumber: 16, code: "const pivot = values[end];", indentation: 1 },
    { id: "initialize-boundary", lineNumber: 17, code: "let boundary = start - 1;", indentation: 1 },
    { id: "scan-loop", lineNumber: 19, code: "for (let scan = start; scan < end; scan += 1) {", indentation: 1 },
    { id: "compare-to-pivot", lineNumber: 20, code: "if (values[scan] <= pivot) {", indentation: 2 },
    { id: "advance-boundary", lineNumber: 21, code: "boundary += 1;", indentation: 3 },
    { id: "swap-lower", lineNumber: 22, code: "[values[boundary], values[scan]] = [values[scan], values[boundary]];", indentation: 3 },
    { id: "place-pivot", lineNumber: 27, code: "[values[boundary + 1], values[end]] = [values[end], values[boundary + 1]];", indentation: 1 },
    { id: "return-pivot", lineNumber: 28, code: "return boundary + 1;", indentation: 1 },
  ]),
  block(sourceBlockIds.javascript, "javascript", "Quick Sort JavaScript", [
    { id: "function", lineNumber: 1, code: "function quickSort(input) {", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "const values = [...input];", indentation: 1 },
    { id: "call-root", lineNumber: 3, code: "quickSortRange(values, 0, values.length - 1);", indentation: 1 },
    { id: "return-result", lineNumber: 4, code: "return values;", indentation: 1 },
    { id: "sort-function", lineNumber: 7, code: "function quickSortRange(values, start, end) {", indentation: 0 },
    { id: "check-base-case", lineNumber: 8, code: "if (start >= end) return;", indentation: 1 },
    { id: "partition-call", lineNumber: 10, code: "const pivotIndex = partition(values, start, end);", indentation: 1 },
    { id: "call-left", lineNumber: 11, code: "quickSortRange(values, start, pivotIndex - 1);", indentation: 1 },
    { id: "call-right", lineNumber: 12, code: "quickSortRange(values, pivotIndex + 1, end);", indentation: 1 },
    { id: "choose-pivot", lineNumber: 16, code: "const pivot = values[end];", indentation: 1 },
    { id: "initialize-boundary", lineNumber: 17, code: "let boundary = start - 1;", indentation: 1 },
    { id: "scan-loop", lineNumber: 19, code: "for (let scan = start; scan < end; scan += 1) {", indentation: 1 },
    { id: "compare-to-pivot", lineNumber: 20, code: "if (values[scan] <= pivot) {", indentation: 2 },
    { id: "advance-boundary", lineNumber: 21, code: "boundary += 1;", indentation: 3 },
    { id: "swap-lower", lineNumber: 22, code: "[values[boundary], values[scan]] = [values[scan], values[boundary]];", indentation: 3 },
    { id: "place-pivot", lineNumber: 27, code: "[values[boundary + 1], values[end]] = [values[end], values[boundary + 1]];", indentation: 1 },
    { id: "return-pivot", lineNumber: 28, code: "return boundary + 1;", indentation: 1 },
  ]),
  block(sourceBlockIds.python, "python", "Quick Sort Python", [
    { id: "function", lineNumber: 1, code: "def quick_sort(input_values):", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "values = list(input_values)", indentation: 1 },
    { id: "call-root", lineNumber: 3, code: "_sort_range(values, 0, len(values) - 1)", indentation: 1 },
    { id: "return-result", lineNumber: 4, code: "return values", indentation: 1 },
    { id: "check-base-case", lineNumber: 8, code: "if start >= end:", indentation: 1 },
    { id: "return-range", lineNumber: 9, code: "return", indentation: 2 },
    { id: "partition-call", lineNumber: 11, code: "pivot_index = _partition(values, start, end)", indentation: 1 },
    { id: "call-left", lineNumber: 12, code: "_sort_range(values, start, pivot_index - 1)", indentation: 1 },
    { id: "call-right", lineNumber: 13, code: "_sort_range(values, pivot_index + 1, end)", indentation: 1 },
    { id: "choose-pivot", lineNumber: 17, code: "pivot = values[end]", indentation: 1 },
    { id: "initialize-boundary", lineNumber: 18, code: "boundary = start - 1", indentation: 1 },
    { id: "scan-loop", lineNumber: 20, code: "for scan in range(start, end):", indentation: 1 },
    { id: "compare-to-pivot", lineNumber: 21, code: "if values[scan] <= pivot:", indentation: 2 },
    { id: "advance-boundary", lineNumber: 22, code: "boundary += 1", indentation: 3 },
    { id: "swap-lower", lineNumber: 23, code: "values[boundary], values[scan] = values[scan], values[boundary]", indentation: 3 },
    { id: "place-pivot", lineNumber: 25, code: "values[boundary + 1], values[end] = values[end], values[boundary + 1]", indentation: 1 },
    { id: "return-pivot", lineNumber: 26, code: "return boundary + 1", indentation: 1 },
  ]),
  block(sourceBlockIds.java, "java", "Quick Sort Java", [
    { id: "function", lineNumber: 1, code: "public static int[] quickSort(int[] input) {", indentation: 0 },
    { id: "copy-input", lineNumber: 2, code: "int[] values = input.clone();", indentation: 1 },
    { id: "call-root", lineNumber: 3, code: "sortRange(values, 0, values.length - 1);", indentation: 1 },
    { id: "return-result", lineNumber: 4, code: "return values;", indentation: 1 },
    { id: "check-base-case", lineNumber: 8, code: "if (start >= end) return;", indentation: 1 },
    { id: "partition-call", lineNumber: 10, code: "int pivotIndex = partition(values, start, end);", indentation: 1 },
    { id: "call-left", lineNumber: 11, code: "sortRange(values, start, pivotIndex - 1);", indentation: 1 },
    { id: "call-right", lineNumber: 12, code: "sortRange(values, pivotIndex + 1, end);", indentation: 1 },
    { id: "choose-pivot", lineNumber: 16, code: "int pivot = values[end];", indentation: 1 },
    { id: "initialize-boundary", lineNumber: 17, code: "int boundary = start - 1;", indentation: 1 },
    { id: "scan-loop", lineNumber: 19, code: "for (int scan = start; scan < end; scan++) {", indentation: 1 },
    { id: "compare-to-pivot", lineNumber: 20, code: "if (values[scan] <= pivot) {", indentation: 2 },
    { id: "advance-boundary", lineNumber: 21, code: "boundary++;", indentation: 3 },
    { id: "swap-lower", lineNumber: 22, code: "swap values[boundary] and values[scan]", indentation: 3 },
    { id: "place-pivot", lineNumber: 27, code: "swap values[boundary + 1] and values[end]", indentation: 1 },
    { id: "return-pivot", lineNumber: 28, code: "return boundary + 1;", indentation: 1 },
  ]),
];

function refs(
  semanticStepId: (typeof quickSortSemanticSteps)[number],
  fallbackLabel: string,
  lineIds: readonly string[],
): SemanticSourceReference {
  return {
    semanticStepId,
    fallbackLabel,
    references: quickSortSourceBlocks.map((block) => {
      const available = new Set(block.lines.map((line) => line.id));
      const filtered = lineIds.filter((lineId) => available.has(lineId));
      return {
        blockId: block.id,
        lineIds: filtered.length > 0 ? filtered : [block.lines[0]?.id ?? "function"],
      };
    }),
  };
}

export const quickSortSemanticSourceMap: readonly SemanticSourceReference[] = [
  refs("copy-input", "Copy input", ["copy-input"]),
  refs("call-root", "Call root range", ["call-root"]),
  refs("enter-range", "Open range", ["enter-range", "sort-function"]),
  refs("check-base-case", "Check base case", ["check-base-case", "return-range"]),
  refs("choose-pivot", "Choose pivot", ["choose-pivot"]),
  refs("initialize-partition", "Initialize boundary", ["initialize-boundary"]),
  refs("scan-value", "Scan value", ["scan-loop"]),
  refs("compare-to-pivot", "Compare with pivot", ["compare-to-pivot"]),
  refs("expand-lower-partition", "Advance boundary", ["advance-boundary"]),
  refs("swap-into-lower-partition", "Swap into lower partition", ["swap-lower"]),
  refs("keep-upper-region", "Keep value in upper region", ["keep-upper", "compare-to-pivot"]),
  refs("place-pivot", "Place pivot", ["place-pivot"]),
  refs("partition-complete", "Return pivot index", ["return-pivot"]),
  refs("sort-left-partition", "Sort left partition", ["call-left"]),
  refs("resume-after-left", "Resume after left", ["call-left"]),
  refs("sort-right-partition", "Sort right partition", ["call-right"]),
  refs("return-range", "Return sorted range", ["return-range"]),
  refs("return-result", "Return result", ["return-result"]),
];

export const quickSortSortingMetadata: SortingAlgorithmMetadata = {
  id: quickSortMetadata.algorithmId,
  name: "Quick Sort",
  shortDescription: "Choose a pivot, partition values around it, and recursively sort both regions.",
  family: "DIVIDE_AND_CONQUER",
  stable: false,
  inPlace: true,
  adaptive: false,
  comparisonBased: true,
  complexity: quickSortComplexity,
  commonUseCases: ["In-place sorting over a working copy", "Partition-based reasoning", "Divide-and-conquer interviews"],
  majorWeaknesses: ["Last-element pivots can create O(n^2) traces", "Not stable", "Deep recursion on sorted or all-equal input"],
  prerequisiteConcepts: ["arrays", "recursion", "call stack", "range boundaries", "comparisons", "swaps"],
};

export function generateQuickSortPredictionQuestions(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], QuickSortSnapshot, QuickSortEvent>,
): readonly PredictionQuestion[] {
  const pivot = trace.events.find((event) => event.type === "SET_VARIABLE" && event.name === "pivotValue");
  const boundaryMove = trace.events.find((event) => event.type === "PHASE_CHANGED" && event.phase === "expanding-lower-partition");
  const placement = trace.events.find((event) => event.type === "SWAP_VALUES" && event.source?.semanticStepId === "place-pivot");
  const rightCall = trace.events.find((event) => event.type === "PHASE_CHANGED" && event.phase === "sorting-right-partition");
  const questions: PredictionQuestion[] = [];
  if (pivot?.type === "SET_VARIABLE") {
    questions.push({
      id: `${trace.executionId}:beginning:pivot`,
      type: "STATE_REASONING",
      checkpointPosition: "beginning",
      prompt: "Which value becomes the pivot?",
      triggerSequence: pivot.sequence,
      options: [
        { id: `pivot-${pivot.value}`, label: String(pivot.value) },
        { id: "first-value", label: String(trace.input.values[0] ?? "") },
        { id: "middle-value", label: String(trace.input.values[Math.floor((trace.input.values.length - 1) / 2)] ?? "") },
      ],
      correctOptionId: `pivot-${pivot.value}`,
      explanation: "This Lomuto lesson chooses the final value in the active range as the pivot.",
    });
  }
  if (boundaryMove) {
    questions.push({
      id: `${trace.executionId}:middle-a:boundary`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-a",
      prompt: "Will the partition boundary move?",
      triggerSequence: boundaryMove.sequence,
      options: [
        { id: "yes", label: "Yes, the value joins the lower partition" },
        { id: "no", label: "No, greater values leave it unchanged" },
      ],
      correctOptionId: "yes",
      explanation: "The boundary moves when the scanned value is less than or equal to the pivot.",
    });
  }
  if (placement?.type === "SWAP_VALUES") {
    questions.push({
      id: `${trace.executionId}:middle-b:pivot-position`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-b",
      prompt: "Where will the pivot be placed?",
      triggerSequence: placement.sequence,
      options: [
        { id: `index-${placement.indices[0]}`, label: `Index ${placement.indices[0]}` },
        { id: `index-${placement.indices[1]}`, label: `Index ${placement.indices[1]}` },
        { id: "middle", label: "Always the midpoint" },
      ],
      correctOptionId: `index-${placement.indices[0]}`,
      explanation: "The pivot moves to boundary + 1, immediately after the lower partition.",
    });
  }
  if (rightCall) {
    const depth = trace.finalSnapshot.counters.maximumRecursionDepth;
    const uneven = depth >= Math.max(3, trace.input.values.length - 1);
    questions.push({
      id: `${trace.executionId}:ending:balance`,
      type: "STATE_REASONING",
      checkpointPosition: "ending",
      prompt: "Is this partition pattern balanced or highly uneven?",
      triggerSequence: rightCall.sequence,
      options: [
        { id: uneven ? "uneven" : "balanced", label: uneven ? "Highly uneven" : "Balanced enough" },
        { id: uneven ? "balanced" : "uneven", label: uneven ? "Balanced enough" : "Highly uneven" },
      ],
      correctOptionId: uneven ? "uneven" : "balanced",
      explanation: uneven
        ? "Last-element pivots on this input keep creating one tiny side and one large side, deepening recursion."
        : "The pivot positions leave meaningful work on both sides, keeping recursion shallower.",
    });
  }
  return questions;
}

export const quickSortDefinition: AlgorithmDefinition<
  NumericArrayInput,
  readonly number[],
  QuickSortEvent,
  QuickSortSnapshot
> = {
  id: quickSortMetadata.algorithmId,
  version: quickSortMetadata.algorithmVersion,
  category: "sorting",
  name: quickSortSortingMetadata.name,
  description: quickSortSortingMetadata.shortDescription,
  input: {
    defaultInput: defaultSortingInput,
    validate: validateNumericArrayInput,
  },
  execute: createQuickSortExecutionTrace,
  reducer: quickSortSnapshotReducer,
  createInitialSnapshot: (input) => createQuickSortSnapshot(input.values),
  metadata: {
    concepts: quickSortSortingMetadata.prerequisiteConcepts,
    complexity: quickSortComplexity,
    sourceBlocks: quickSortSourceBlocks,
    semanticSourceMap: quickSortSemanticSourceMap,
  },
};

export const quickSortLesson: AlgorithmLesson = {
  id: "quick-sort-lesson",
  algorithmId: quickSortMetadata.algorithmId,
  title: "Quick Sort",
  summary: "Choose a pivot, partition the active range, finalize the pivot, then recursively sort both sides.",
  learningObjectives: [
    "Explain last-element Lomuto partitioning with inclusive ranges.",
    "Trace the scan pointer, boundary, pivot, lower partition, and inspected upper region.",
    "Distinguish a partitioned range from a fully sorted range.",
    "Explain why balanced partitions are O(n log n) and poor pivots can be O(n^2).",
  ],
  prerequisites: ["arrays", "recursion", "call stack", "range boundaries", "comparisons", "swaps"],
  intuition: {
    title: "The big idea",
    body: [
      "Quick Sort does not split at the midpoint. It chooses a pivot, rearranges the range around that pivot, and recursively sorts the two regions on either side.",
    ],
  },
  mechanics: {
    title: "How Lomuto partitioning works",
    body: [
      "This lesson chooses the final value in each active range as the pivot.",
      "The boundary marks the end of the lower partition. Every value at or before it belongs on the pivot's left side.",
      "Values equal to the pivot are placed in the lower partition in this implementation.",
      "After partitioning, only the pivot is finalized; the two sides still need recursive sorting.",
    ],
  },
  interviewReasoning: {
    title: "Why partition quality matters",
    body: [
      "Each partition scans its active range in linear time.",
      "Balanced partitions create about log2(n) levels, giving O(n log n) time.",
      "If the pivot repeatedly creates one empty partition and one n - 1 partition, the work becomes n + (n - 1) + ... = O(n^2).",
      "Quick Sort is not stable because swaps can change the relative order of equal values.",
    ],
  },
  sourceBlocks: quickSortSourceBlocks,
  sourceMap: quickSortSemanticSourceMap,
  complexity: {
    summary: "Partitioning is linear per range; balanced recursion is shallow, while poor last-element pivots create deep recursion.",
    ...quickSortComplexity,
  },
  commonMistakes: [
    { id: "midpoint", title: "Confusing Quick Sort with midpoint splitting", correction: "Quick Sort partitions around a pivot value, not a fixed midpoint." },
    { id: "scan-pivot", title: "Scanning through the pivot", correction: "Lomuto scans from start through end - 1; end holds the pivot." },
    { id: "boundary", title: "Moving the boundary for greater values", correction: "The boundary moves only when the scanned value is <= pivot." },
    { id: "final-swap", title: "Forgetting the final pivot swap", correction: "The pivot moves to boundary + 1 after scanning." },
    { id: "include-pivot", title: "Recursively including the pivot", correction: "Child ranges are start..pivot - 1 and pivot + 1..end." },
    { id: "partition-sorted", title: "Calling both sides sorted after partitioning", correction: "Partitioning finalizes only the pivot." },
    { id: "stable", title: "Claiming Quick Sort is stable", correction: "This implementation can move equal values through swaps." },
  ],
  predictions: [],
  reviewQuestions: [
    {
      id: "partitioned-vs-sorted",
      prompt: "What is guaranteed after pivot placement?",
      answer: "The pivot is in its final sorted position; left values are <= pivot and right values are > pivot, but each side may still be internally unsorted.",
    },
  ],
};
